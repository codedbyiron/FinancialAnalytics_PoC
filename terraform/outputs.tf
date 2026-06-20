output "aws_region" {
  description = "AWS region"
  value       = var.aws_region
}

output "s3_bucket_name" {
  description = "Private S3 bucket for bank statements"
  value       = module.s3.bucket_name
}

output "app_secret_name" {
  description = "Secrets Manager secret name for application credentials"
  value       = module.secrets.secret_name
}

output "app_secret_arn" {
  description = "Secrets Manager secret ARN"
  value       = module.secrets.secret_arn
  sensitive   = true
}

output "rds_endpoint" {
  description = "RDS PostgreSQL endpoint"
  value       = module.rds.endpoint
}

output "ecr_backend_repository_url" {
  description = "ECR repository URL for backend image"
  value       = module.ecr.backend_repository_url
}

output "ecr_frontend_repository_url" {
  description = "ECR repository URL for frontend image"
  value       = module.ecr.frontend_repository_url
}

output "ecs_cluster_name" {
  description = "ECS cluster name"
  value       = module.ecs.cluster_name
}

output "alb_dns_name" {
  description = "Application Load Balancer DNS name"
  value       = module.ecs.alb_dns_name
}

output "backend_url" {
  description = "Backend API URL"
  value       = "http://${module.ecs.alb_dns_name}"
}

output "frontend_url" {
  description = "Frontend URL"
  value       = "http://${module.ecs.alb_dns_name}"
}

output "ecs_task_role_arn" {
  description = "ECS task role ARN (used by app to fetch secrets and access S3)"
  value       = module.iam.task_role_arn
}
