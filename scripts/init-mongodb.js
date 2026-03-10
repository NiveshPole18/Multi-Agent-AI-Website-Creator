// MongoDB initialization script for Intuitive SaaS platform
// Creates collections with indexes and validation schemas

const db = db.getSiblingDB('intuitive_db');

// Create collections with validation schemas
const collectionSchemas = {
  users: {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['email', 'username', 'passwordHash'],
        properties: {
          _id: { bsonType: 'objectId' },
          email: { bsonType: 'string', pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$' },
          username: { bsonType: 'string', minLength: 3 },
          passwordHash: { bsonType: 'string' },
          displayName: { bsonType: 'string' },
          avatarUrl: { bsonType: 'string' },
          bio: { bsonType: 'string' },
          organization: { bsonType: 'string' },
          role: { enum: ['ADMIN', 'USER', 'VIEWER'] },
          status: { enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'DELETED'] },
          emailVerified: { bsonType: 'bool' },
          lastLogin: { bsonType: 'date' },
          createdAt: { bsonType: 'date' },
          updatedAt: { bsonType: 'date' }
        }
      }
    }
  },

  prompts: {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['userId', 'name'],
        properties: {
          _id: { bsonType: 'objectId' },
          userId: { bsonType: 'string' },
          name: { bsonType: 'string' },
          description: { bsonType: 'string' },
          category: { bsonType: 'string' },
          visibility: { enum: ['PRIVATE', 'TEAM', 'PUBLIC'] },
          status: { enum: ['ACTIVE', 'ARCHIVED', 'DELETED'] },
          tags: { bsonType: 'array', items: { bsonType: 'string' } },
          currentVersionId: { bsonType: 'string' },
          isPublished: { bsonType: 'bool' },
          createdAt: { bsonType: 'date' },
          updatedAt: { bsonType: 'date' }
        }
      }
    }
  },

  promptVersions: {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['promptId', 'version', 'content'],
        properties: {
          _id: { bsonType: 'objectId' },
          promptId: { bsonType: 'string' },
          version: { bsonType: 'int' },
          content: { bsonType: 'string' },
          systemPrompt: { bsonType: 'string' },
          userPrompt: { bsonType: 'string' },
          model: { bsonType: 'string' },
          temperature: { bsonType: 'double' },
          maxTokens: { bsonType: 'int' },
          isPublished: { bsonType: 'bool' },
          createdAt: { bsonType: 'date' }
        }
      }
    }
  },

  agents: {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['userId', 'name', 'promptId'],
        properties: {
          _id: { bsonType: 'objectId' },
          userId: { bsonType: 'string' },
          name: { bsonType: 'string' },
          promptId: { bsonType: 'string' },
          type: { enum: ['AUTONOMOUS', 'INTERACTIVE', 'SUPERVISED'] },
          status: { enum: ['ACTIVE', 'INACTIVE', 'TESTING'] },
          visibility: { enum: ['PRIVATE', 'TEAM', 'PUBLIC'] },
          modelProvider: { bsonType: 'string' },
          modelName: { bsonType: 'string' },
          tools: { bsonType: 'array', items: { bsonType: 'string' } },
          createdAt: { bsonType: 'date' },
          updatedAt: { bsonType: 'date' }
        }
      }
    }
  },

  workflows: {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['userId', 'name'],
        properties: {
          _id: { bsonType: 'objectId' },
          userId: { bsonType: 'string' },
          name: { bsonType: 'string' },
          description: { bsonType: 'string' },
          visibility: { enum: ['PRIVATE', 'TEAM', 'PUBLIC'] },
          status: { enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'] },
          steps: { bsonType: 'array' },
          triggers: { bsonType: 'array', items: { bsonType: 'string' } },
          createdAt: { bsonType: 'date' },
          updatedAt: { bsonType: 'date' }
        }
      }
    }
  }
};

// Create collections with schemas
Object.entries(collectionSchemas).forEach(([collectionName, schema]) => {
  try {
    db.createCollection(collectionName, schema);
    console.log(`✓ Created collection: ${collectionName}`);
  } catch (error) {
    if (error.codeName === 'NamespaceExists') {
      console.log(`• Collection already exists: ${collectionName}`);
    } else {
      console.error(`✗ Error creating collection ${collectionName}:`, error.message);
    }
  }
});

// Create indexes for performance optimization
const indexes = {
  users: [
    { key: { email: 1 }, unique: true },
    { key: { username: 1 }, unique: true },
    { key: { status: 1 } }
  ],

  prompts: [
    { key: { userId: 1 } },
    { key: { visibility: 1 } },
    { key: { status: 1 } },
    { key: { createdAt: -1 } },
    { key: { name: 'text', description: 'text' } } // Full-text search
  ],

  promptVersions: [
    { key: { promptId: 1, version: 1 }, unique: true },
    { key: { model: 1 } },
    { key: { createdAt: -1 } }
  ],

  agents: [
    { key: { userId: 1 } },
    { key: { promptId: 1 } },
    { key: { type: 1 } },
    { key: { status: 1 } },
    { key: { name: 'text', description: 'text' } } // Full-text search
  ],

  agentExecutions: [
    { key: { agentId: 1 } },
    { key: { status: 1 } },
    { key: { startTime: -1 } }
  ],

  workflows: [
    { key: { userId: 1 } },
    { key: { status: 1 } },
    { key: { createdAt: -1 } }
  ],

  workflowExecutions: [
    { key: { workflowId: 1 } },
    { key: { status: 1 } },
    { key: { startTime: -1 } }
  ],

  sessions: [
    { key: { userId: 1 } },
    { key: { token: 1 }, unique: true },
    { key: { expiresAt: 1 }, expireAfterSeconds: 0 } // TTL index
  ],

  apiKeys: [
    { key: { userId: 1 } },
    { key: { key: 1 }, unique: true }
  ],

  executionLogs: [
    { key: { userId: 1 } },
    { key: { level: 1 } },
    { key: { createdAt: -1 } },
    { key: { createdAt: 1 }, expireAfterSeconds: 2592000 } // 30 days TTL
  ],

  auditLogs: [
    { key: { userId: 1 } },
    { key: { action: 1 } },
    { key: { resourceId: 1 } },
    { key: { createdAt: -1 } }
  ],

  notifications: [
    { key: { userId: 1 } },
    { key: { isRead: 1 } },
    { key: { createdAt: -1 } }
  ]
};

// Apply indexes
Object.entries(indexes).forEach(([collectionName, indexList]) => {
  const collection = db.getCollection(collectionName);
  indexList.forEach((indexSpec) => {
    try {
      collection.createIndex(indexSpec.key, {
        ...(indexSpec.unique && { unique: true }),
        ...(indexSpec.expireAfterSeconds !== undefined && { 
          expireAfterSeconds: indexSpec.expireAfterSeconds 
        })
      });
      console.log(`✓ Created index on ${collectionName}: ${JSON.stringify(indexSpec.key)}`);
    } catch (error) {
      console.error(`✗ Error creating index on ${collectionName}:`, error.message);
    }
  });
});

console.log('\n✓ MongoDB initialization complete!');
