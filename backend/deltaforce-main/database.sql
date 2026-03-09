-- 创建数据库
CREATE DATABASE IF NOT EXISTS `deltaforce` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE `deltaforce`;

-- 创建 access 表
CREATE TABLE IF NOT EXISTS `df_access` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `qq` varchar(20) NOT NULL COMMENT 'QQ号',
  `openid` varchar(100) DEFAULT NULL COMMENT 'OpenID',
  `access_token` varchar(255) DEFAULT NULL COMMENT 'Access Token',
  `cookie` text DEFAULT NULL COMMENT 'Cookie信息',
  `create_time` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `qq` (`qq`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户访问凭证表';
