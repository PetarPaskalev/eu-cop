resource "aws_elasticache_replication_group" "this" {
  replication_group_id       = "quillon-${var.env}-${var.name}"
  description                = "Cache for ${var.name}"
  engine                     = "redis"
  engine_version             = "7.1"
  node_type                  = var.node_type
  num_cache_clusters         = var.nodes
  automatic_failover_enabled = var.nodes > 1
  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
  subnet_group_name          = var.subnet_group
  security_group_ids         = var.security_group_ids
  tags                       = var.tags
}
