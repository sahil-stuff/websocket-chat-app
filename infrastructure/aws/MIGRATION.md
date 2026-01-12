# AWS Migration Guide

## When to Migrate from Render to AWS

Consider AWS when you need:
- Better performance and reliability
- More control over infrastructure
- Auto-scaling capabilities
- Lower costs at scale (>$100/month spending)
- Advanced features (Lambda, SQS, CloudFront, etc.)

**Estimated Costs**: $50-150/month (vs Render's $7-25/month)

---

## AWS Services Mapping

### Current Render Setup → AWS Equivalent

| Component | Render | AWS | Monthly Cost |
|-----------|--------|-----|--------------|
| App Server | Web Service | EC2 t3.micro / ECS Fargate | $8-30 |
| Database | External MongoDB | DocumentDB / Atlas | $0-200 |
| File Storage | Local disk | S3 | $1-5 |
| Queue | In-memory | SQS | $0-1 |
| Cache | In-memory | ElastiCache (Redis) | $15-50 |
| CDN | None | CloudFront | $1-10 |
| Load Balancer | Included | ALB | $20 |
| Domain/SSL | Included | Route53 + ACM | $1 |

**Total**: ~$50-300/month depending on traffic

---

## Migration Strategies

### Strategy 1: EC2 (Simplest)
Run your app on a virtual server, similar to current setup.

**Pros**:
- Easy migration
- Full control
- SSH access

**Cons**:
- Manual scaling
- You manage OS updates
- Single point of failure

**Best for**: Getting started with AWS, <1000 concurrent users

### Strategy 2: ECS Fargate (Recommended)
Run your app in containers without managing servers.

**Pros**:
- Auto-scaling
- No server management
- Better resource utilization
- Easy rollbacks

**Cons**:
- Slightly more expensive
- Learning curve

**Best for**: Production apps, scalability needed

### Strategy 3: Lambda + API Gateway (Serverless)
Break app into serverless functions.

**Pros**:
- Pay per request
- Infinite scaling
- No servers

**Cons**:
- Requires code refactoring
- WebSocket needs special setup (AWS IoT Core)
- Cold starts

**Best for**: Variable traffic, cost optimization

---

## Step-by-Step Migration (EC2)

### Prerequisites
- AWS Account
- AWS CLI installed
- Basic AWS knowledge

### 1. Setup AWS Account
```bash
# Install AWS CLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Configure
aws configure
# Enter: Access Key, Secret Key, Region (us-east-1), Output format (json)
```

### 2. Create EC2 Instance
```bash
# Create key pair
aws ec2 create-key-pair --key-name websocket-chat --query 'KeyMaterial' --output text > websocket-chat.pem
chmod 400 websocket-chat.pem

# Launch t3.micro instance (free tier eligible)
aws ec2 run-instances \
  --image-id ami-0c55b159cbfafe1f0 \
  --instance-type t3.micro \
  --key-name websocket-chat \
  --security-groups websocket-chat-sg \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=WebSocket-Chat}]'
```

### 3. Configure Security Group
```bash
# Create security group
aws ec2 create-security-group \
  --group-name websocket-chat-sg \
  --description "Security group for WebSocket Chat"

# Allow HTTP (80)
aws ec2 authorize-security-group-ingress \
  --group-name websocket-chat-sg \
  --protocol tcp \
  --port 80 \
  --cidr 0.0.0.0/0

# Allow HTTPS (443)
aws ec2 authorize-security-group-ingress \
  --group-name websocket-chat-sg \
  --protocol tcp \
  --port 443 \
  --cidr 0.0.0.0/0

# Allow SSH (22) - your IP only
aws ec2 authorize-security-group-ingress \
  --group-name websocket-chat-sg \
  --protocol tcp \
  --port 22 \
  --cidr YOUR_IP/32
```

### 4. SSH into Instance
```bash
# Get public IP
aws ec2 describe-instances \
  --filters "Name=tag:Name,Values=WebSocket-Chat" \
  --query 'Reservations[0].Instances[0].PublicIpAddress' \
  --output text

# SSH in
ssh -i websocket-chat.pem ubuntu@YOUR_INSTANCE_IP
```

### 5. Setup Server
```bash
# On EC2 instance:

# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2 (process manager)
sudo npm install -g pm2

# Install Nginx (reverse proxy)
sudo apt install -y nginx

# Clone your repository
git clone https://github.com/YOUR_USERNAME/WebSocket.git
cd WebSocket

# Install dependencies
npm install
cd client && npm install && npm run build && cd ..

# Create .env file
nano .env
# Copy your environment variables

# Start with PM2
pm2 start index.js --name websocket-chat
pm2 save
pm2 startup
```

### 6. Configure Nginx
```bash
sudo nano /etc/nginx/sites-available/websocket-chat
```

Add:
```nginx
server {
    listen 80;
    server_name YOUR_DOMAIN_OR_IP;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/websocket-chat /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 7. Setup S3 for File Storage
```bash
# Create S3 bucket
aws s3 mb s3://websocket-chat-uploads --region us-east-1

# Set environment variables
echo "STORAGE_PROVIDER=s3" >> .env
echo "AWS_S3_BUCKET=websocket-chat-uploads" >> .env
echo "AWS_REGION=us-east-1" >> .env

# Restart app
pm2 restart websocket-chat
```

### 8. Setup Redis (Optional)
```bash
# Create ElastiCache Redis cluster
aws elasticache create-cache-cluster \
  --cache-cluster-id websocket-chat-redis \
  --engine redis \
  --cache-node-type cache.t3.micro \
  --num-cache-nodes 1

# Get endpoint
aws elasticache describe-cache-clusters \
  --cache-cluster-id websocket-chat-redis \
  --show-cache-node-info

# Update .env
echo "CACHE_PROVIDER=redis" >> .env
echo "REDIS_HOST=your-redis-endpoint" >> .env
```

---

## Migration with Terraform (Infrastructure as Code)

Create `infrastructure/aws/main.tf`:

```hcl
# See infrastructure/aws/terraform/ directory for complete templates
```

Deploy:
```bash
cd infrastructure/aws/terraform
terraform init
terraform plan
terraform apply
```

---

## Monitoring & Logging

### CloudWatch Logs
```bash
# Install CloudWatch agent
wget https://s3.amazonaws.com/amazoncloudwatch-agent/ubuntu/amd64/latest/amazon-cloudwatch-agent.deb
sudo dpkg -i amazon-cloudwatch-agent.deb

# Configure PM2 to send logs to CloudWatch
pm2 install pm2-cloudwatch
```

### CloudWatch Alarms
```bash
# CPU alarm
aws cloudwatch put-metric-alarm \
  --alarm-name cpu-high \
  --alarm-description "Alert when CPU exceeds 80%" \
  --metric-name CPUUtilization \
  --namespace AWS/EC2 \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold
```

---

## Auto-Scaling (Advanced)

Use Auto Scaling Groups with ECS Fargate:

See `infrastructure/aws/ecs-fargate/` for complete templates.

---

## Cost Optimization

### 1. Use Reserved Instances
Save 30-50% by committing to 1-3 years.

### 2. Use Spot Instances
Save 70-90% for non-critical workloads.

### 3. Right-Size Resources
Start small (t3.micro), scale as needed.

### 4. Use CloudFront CDN
Cache static assets, reduce bandwidth costs.

### 5. Enable S3 Lifecycle Policies
Auto-delete old files, move to cheaper storage tiers.

---

## Rollback Plan

If migration fails, you can quickly rollback to Render:

1. Keep Render service running during migration
2. Test AWS thoroughly
3. Update DNS when confident
4. Keep Render for 7 days as backup
5. Delete Render service after validation

---

## Support

- **AWS Support**: https://console.aws.amazon.com/support/
- **AWS Forums**: https://forums.aws.amazon.com/
- **Our Documentation**: `/infrastructure/aws/docs/`

---

## Estimated Timeline

- **Setup** (1-2 days): Create AWS account, learn basics
- **Migration** (3-5 days): Deploy app, configure services
- **Testing** (2-3 days): Verify all features work
- **DNS Cutover** (1 day): Switch traffic to AWS
- **Monitoring** (1 week): Watch for issues

**Total**: 1-2 weeks for complete migration

---

Your app is already configured with AWS support through the platform abstraction layer. Just set the environment variables and you're ready to go!
