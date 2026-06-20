data "aws_availability_zones" "available" {
  state = "available"
}

data "aws_caller_identity" "current" {}

module "networking" {
  source = "./modules/networking"

  project_name = var.project_name
  environment  = var.environment
  aws_region   = var.aws_region
}

module "s3" {
  source = "./modules/s3"

  project_name = var.project_name
  environment  = var.environment
  account_id   = data.aws_caller_identity.current.account_id
}

module "rds" {
  source = "./modules/rds"

  project_name         = var.project_name
  environment          = var.environment
  db_name              = var.db_name
  db_username          = var.db_username
  db_instance_class    = var.db_instance_class
  db_allocated_storage = var.db_allocated_storage
  vpc_id               = module.networking.vpc_id
  subnet_ids           = module.networking.private_subnet_ids
  security_group_ids   = [module.networking.rds_security_group_id]
}

module "secrets" {
  source = "./modules/secrets"

  project_name   = var.project_name
  environment    = var.environment
  database_url   = module.rds.database_url
  openai_api_key = var.openai_api_key
}

module "iam" {
  source = "./modules/iam"

  project_name   = var.project_name
  environment    = var.environment
  aws_region     = var.aws_region
  s3_bucket_arn  = module.s3.bucket_arn
  app_secret_arn = module.secrets.secret_arn
  account_id     = data.aws_caller_identity.current.account_id
}

module "ecr" {
  source = "./modules/ecr"

  project_name = var.project_name
  environment  = var.environment
}

module "ecs" {
  source = "./modules/ecs"

  project_name                = var.project_name
  environment                 = var.environment
  aws_region                  = var.aws_region
  vpc_id                      = module.networking.vpc_id
  public_subnet_ids           = module.networking.public_subnet_ids
  private_subnet_ids          = module.networking.private_subnet_ids
  execution_role_arn          = module.iam.execution_role_arn
  task_role_arn               = module.iam.task_role_arn
  backend_repository_url      = module.ecr.backend_repository_url
  frontend_repository_url     = module.ecr.frontend_repository_url
  s3_bucket_name              = module.s3.bucket_name
  app_secret_arn              = module.secrets.secret_arn
  app_secret_name             = module.secrets.secret_name
  cors_origins                = var.cors_origins
  frontend_api_url            = var.frontend_api_url
  backend_cpu                 = var.backend_cpu
  backend_memory              = var.backend_memory
  frontend_cpu                = var.frontend_cpu
  frontend_memory             = var.frontend_memory
  desired_count               = var.desired_count
  alb_security_group_id       = module.networking.alb_security_group_id
  backend_security_group_id   = module.networking.backend_security_group_id
  frontend_security_group_id  = module.networking.frontend_security_group_id
}
