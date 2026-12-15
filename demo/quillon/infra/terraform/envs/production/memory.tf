# Agent memory: Postgres (pgvector) in-cluster + provider-side Threads store.

module "memory_db" {
  source         = "../../modules/rds"
  name           = "memory"
  env            = "production"
  instance_class = "db.r7g.xlarge"
  storage_gb     = 800
  extensions     = ["vector"]
}

resource "kubernetes_config_map" "memory_llm" {
  metadata {
    name      = "memory-llm"
    namespace = "care"
  }
  data = {
    NORTHWIND_REGION       = "us-east-1"   # Threads API is only offered in us-east-1 (Nov 2026)
    NORTHWIND_THREADS_STORE = "quillon-memory"
    MEMORY_SYNC_CRON       = "30 2 * * *"
  }
}

resource "kubernetes_cron_job_v1" "memory_sync" {
  metadata {
    name      = "memory-sync-threads"
    namespace = "care"
  }
  spec {
    schedule = "30 2 * * *"
    job_template {
      metadata {}
      spec {
        template {
          metadata {}
          spec {
            container {
              name    = "sync"
              image   = "${var.ecr_registry}/memory:${var.memory_image_tag}"
              command = ["node", "dist/jobs/syncThreads.js"]
              env_from {
                config_map_ref { name = "memory-llm" }
              }
              env_from {
                secret_ref { name = "northwind-api" }
              }
            }
            restart_policy = "OnFailure"
          }
        }
      }
    }
  }
}
