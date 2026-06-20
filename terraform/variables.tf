variable "project_name" {
  description = "Project name used for resource naming"
  type        = string
  default     = "expense-tracker"
}

variable "environment" {
  description = "Deployment environment"
  type        = string
  default     = "production"
}

variable "aws_region" {
  description = "AWS region (default: ap-south-1 Mumbai)"
  type        = string
  default     = "ap-south-1"
}

variable "openai_api_key" {
  description = "OpenAI API key stored in Secrets Manager"
  type        = string
  sensitive   = true
  default     = ""
}

variable "cors_origins" {
  description = "Allowed CORS origins for the backend"
  type        = string
  default     = "http://localhost:3000"
}

variable "frontend_api_url" {
  description = "Public API URL exposed to the frontend"
  type        = string
  default     = "http://localhost:8000"
}

variable "db_name" {
  description = "PostgreSQL database name"
  type        = string
  default     = "expense_tracker"
}

variable "db_username" {
  description = "PostgreSQL master username"
  type        = string
  default     = "expense_admin"
}

variable "db_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.t4g.micro"
}

variable "db_allocated_storage" {
  description = "RDS allocated storage in GB"
  type        = number
  default     = 20
}

variable "backend_cpu" {
  description = "ECS backend task CPU units"
  type        = number
  default     = 512
}

variable "backend_memory" {
  description = "ECS backend task memory in MB"
  type        = number
  default     = 1024
}

variable "frontend_cpu" {
  description = "ECS frontend task CPU units"
  type        = number
  default     = 256
}

variable "frontend_memory" {
  description = "ECS frontend task memory in MB"
  type        = number
  default     = 512
}

variable "desired_count" {
  description = "Number of ECS tasks per service"
  type        = number
  default     = 1
}
