resource "aws_msk_cluster" "this" {
  cluster_name           = "quillon-${var.env}"
  kafka_version          = "3.6.0"
  number_of_broker_nodes = var.brokers
  broker_node_group_info {
    instance_type   = var.instance_type
    client_subnets  = var.subnet_ids
    security_groups = var.security_group_ids
    storage_info {
      ebs_storage_info {
        volume_size = var.volume_gb
      }
    }
  }
  encryption_info {
    encryption_in_transit {
      client_broker = "TLS"
      in_cluster    = true
    }
  }
  tags = var.tags
}
