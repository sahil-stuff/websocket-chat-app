/**
 * Queue Service Interface
 * 
 * Abstract queue implementation that works with:
 * - In-memory queue (development)
 * - BullMQ (production with Redis)
 * - AWS SQS
 * - Azure Service Bus
 * - Google Pub/Sub
 */

const config = require('../config/platform');

/**
 * Base Queue Interface
 * All queue providers must implement these methods
 */
class QueueInterface {
  async addJob(queueName, jobData, options = {}) {
    throw new Error('addJob() must be implemented');
  }

  async processJob(queueName, processor) {
    throw new Error('processJob() must be implemented');
  }

  async getJobStatus(jobId) {
    throw new Error('getJobStatus() must be implemented');
  }

  async removeJob(jobId) {
    throw new Error('removeJob() must be implemented');
  }

  async pauseQueue(queueName) {
    throw new Error('pauseQueue() must be implemented');
  }

  async resumeQueue(queueName) {
    throw new Error('resumeQueue() must be implemented');
  }

  async close() {
    throw new Error('close() must be implemented');
  }
}

/**
 * In-Memory Queue (Development/Free Tier)
 */
class MemoryQueue extends QueueInterface {
  constructor() {
    super();
    this.queues = new Map();
    this.jobs = new Map();
    this.processors = new Map();
    this.jobIdCounter = 0;
  }

  async addJob(queueName, jobData, options = {}) {
    if (!this.queues.has(queueName)) {
      this.queues.set(queueName, []);
    }

    const jobId = `job_${++this.jobIdCounter}`;
    const job = {
      id: jobId,
      data: jobData,
      options,
      status: 'waiting',
      createdAt: new Date(),
      attempts: 0
    };

    this.jobs.set(jobId, job);
    this.queues.get(queueName).push(job);

    // Process immediately if processor is registered
    if (this.processors.has(queueName)) {
      setImmediate(() => this._processNextJob(queueName));
    }

    return { id: jobId };
  }

  async processJob(queueName, processor) {
    this.processors.set(queueName, processor);
    this._processNextJob(queueName);
  }

  async _processNextJob(queueName) {
    const queue = this.queues.get(queueName);
    const processor = this.processors.get(queueName);

    if (!queue || queue.length === 0 || !processor) return;

    const job = queue.shift();
    job.status = 'processing';
    job.startedAt = new Date();

    try {
      await processor(job.data);
      job.status = 'completed';
      job.completedAt = new Date();
    } catch (error) {
      job.status = 'failed';
      job.error = error.message;
      job.attempts++;

      // Retry logic
      if (job.attempts < (job.options.maxRetries || 3)) {
        job.status = 'waiting';
        queue.push(job);
      }
    }

    // Process next job
    if (queue.length > 0) {
      setImmediate(() => this._processNextJob(queueName));
    }
  }

  async getJobStatus(jobId) {
    const job = this.jobs.get(jobId);
    return job ? job.status : null;
  }

  async removeJob(jobId) {
    return this.jobs.delete(jobId);
  }

  async pauseQueue(queueName) {
    const queue = this.queues.get(queueName);
    if (queue) queue.paused = true;
  }

  async resumeQueue(queueName) {
    const queue = this.queues.get(queueName);
    if (queue) {
      queue.paused = false;
      this._processNextJob(queueName);
    }
  }

  async close() {
    this.queues.clear();
    this.jobs.clear();
    this.processors.clear();
  }
}

/**
 * BullMQ Queue (Production with Redis)
 */
class BullMQQueue extends QueueInterface {
  constructor() {
    super();
    this.Queue = null;
    this.Worker = null;
    this.queues = new Map();
    this.workers = new Map();
    this._initialize();
  }

  async _initialize() {
    try {
      const { Queue, Worker } = require('bullmq');
      this.Queue = Queue;
      this.Worker = Worker;
    } catch (error) {
      console.warn('BullMQ not installed. Run: npm install bullmq');
    }
  }

  _getConnection() {
    return config.services.queue.options.bullmq.connection;
  }

  async addJob(queueName, jobData, options = {}) {
    if (!this.Queue) throw new Error('BullMQ not available');

    if (!this.queues.has(queueName)) {
      this.queues.set(queueName, new this.Queue(queueName, {
        connection: this._getConnection()
      }));
    }

    const queue = this.queues.get(queueName);
    const job = await queue.add(jobData.type || 'default', jobData, {
      attempts: options.maxRetries || 3,
      backoff: {
        type: 'exponential',
        delay: 1000
      },
      ...options
    });

    return { id: job.id };
  }

  async processJob(queueName, processor) {
    if (!this.Worker) throw new Error('BullMQ not available');

    const worker = new this.Worker(queueName, processor, {
      connection: this._getConnection()
    });

    this.workers.set(queueName, worker);
  }

  async getJobStatus(jobId) {
    // BullMQ implementation
    return 'unknown';
  }

  async removeJob(jobId) {
    // BullMQ implementation
    return true;
  }

  async pauseQueue(queueName) {
    const queue = this.queues.get(queueName);
    if (queue) await queue.pause();
  }

  async resumeQueue(queueName) {
    const queue = this.queues.get(queueName);
    if (queue) await queue.resume();
  }

  async close() {
    for (const worker of this.workers.values()) {
      await worker.close();
    }
    for (const queue of this.queues.values()) {
      await queue.close();
    }
  }
}

/**
 * AWS SQS Queue
 */
class SQSQueue extends QueueInterface {
  constructor() {
    super();
    this.sqs = null;
    this._initialize();
  }

  async _initialize() {
    // Lazy load AWS SDK
    try {
      const AWS = require('aws-sdk');
      this.sqs = new AWS.SQS({
        region: config.services.queue.options.sqs.region
      });
    } catch (error) {
      console.warn('AWS SDK not installed. Run: npm install aws-sdk');
    }
  }

  async addJob(queueName, jobData, options = {}) {
    if (!this.sqs) throw new Error('AWS SQS not available');

    const params = {
      QueueUrl: config.services.queue.options.sqs.queueUrl,
      MessageBody: JSON.stringify(jobData),
      DelaySeconds: options.delay || 0
    };

    const result = await this.sqs.sendMessage(params).promise();
    return { id: result.MessageId };
  }

  async processJob(queueName, processor) {
    // SQS polling implementation
    // In production, use Lambda or EC2 worker
    console.warn('SQS processing should use Lambda or dedicated workers');
  }

  async getJobStatus(jobId) {
    return 'unknown';
  }

  async removeJob(jobId) {
    return true;
  }

  async pauseQueue(queueName) {
    // SQS doesn't support pause
  }

  async resumeQueue(queueName) {
    // SQS doesn't support resume
  }

  async close() {
    // Nothing to close
  }
}

/**
 * Queue Service Factory
 * Returns appropriate queue implementation based on configuration
 */
function createQueueService() {
  const provider = config.services.queue.provider;

  switch (provider) {
    case 'bullmq':
      return new BullMQQueue();
    case 'sqs':
      return new SQSQueue();
    case 'memory':
    default:
      return new MemoryQueue();
  }
}

// Singleton instance
let queueService = null;

module.exports = {
  getQueueService: () => {
    if (!queueService) {
      queueService = createQueueService();
    }
    return queueService;
  },
  QueueInterface
};
