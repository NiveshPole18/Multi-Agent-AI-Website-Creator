-- PostgreSQL initialization script for Intuitive SaaS platform
-- This script creates the base tables and extensions

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For full-text search
CREATE EXTENSION IF NOT EXISTS "hstore"; -- For JSON operations

-- Create ENUM types (Prisma will handle this, but explicit for clarity)
CREATE TYPE user_role AS ENUM ('ADMIN', 'USER', 'VIEWER');
CREATE TYPE user_status AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'DELETED');
CREATE TYPE visibility AS ENUM ('PRIVATE', 'TEAM', 'PUBLIC');
CREATE TYPE prompt_status AS ENUM ('ACTIVE', 'ARCHIVED', 'DELETED');
CREATE TYPE agent_type AS ENUM ('AUTONOMOUS', 'INTERACTIVE', 'SUPERVISED');
CREATE TYPE agent_status AS ENUM ('ACTIVE', 'INACTIVE', 'TESTING');
CREATE TYPE execution_status AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED');
CREATE TYPE test_status AS ENUM ('PENDING', 'RUNNING', 'PASSED', 'FAILED', 'CANCELLED');
CREATE TYPE sandbox_status AS ENUM ('IDLE', 'INITIALIZING', 'RUNNING', 'COMPLETED', 'ERROR', 'TERMINATED');
CREATE TYPE workflow_status AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE environment AS ENUM ('DEVELOPMENT', 'STAGING', 'PRODUCTION');
CREATE TYPE deployment_status AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'ROLLED_BACK');

-- Create indexes for performance
CREATE INDEX idx_user_email ON "User"(email);
CREATE INDEX idx_user_username ON "User"(username);
CREATE INDEX idx_session_user_id ON "Session"("userId");
CREATE INDEX idx_session_token ON "Session"(token);
CREATE INDEX idx_api_key_key ON "ApiKey"(key);
CREATE INDEX idx_prompt_user_id ON "Prompt"("userId");
CREATE INDEX idx_prompt_visibility ON "Prompt"(visibility);
CREATE INDEX idx_prompt_status ON "Prompt"(status);
CREATE INDEX idx_prompt_version_prompt_id ON "PromptVersion"("promptId");
CREATE INDEX idx_prompt_version_model ON "PromptVersion"(model);
CREATE INDEX idx_agent_user_id ON "Agent"("userId");
CREATE INDEX idx_agent_type ON "Agent"(type);
CREATE INDEX idx_execution_status ON "AgentExecution"(status);
CREATE INDEX idx_test_run_user_id ON "TestRun"("userId");
CREATE INDEX idx_test_run_prompt_id ON "TestRun"("promptId");
CREATE INDEX idx_sandbox_user_id ON "SandboxSession"("userId");
CREATE INDEX idx_workflow_user_id ON "Workflow"("userId");
CREATE INDEX idx_workflow_status ON "Workflow"(status);
CREATE INDEX idx_execution_log_level ON "ExecutionLog"(level);
CREATE INDEX idx_audit_log_action ON "AuditLog"(action);
CREATE INDEX idx_notification_is_read ON "Notification"("isRead");

-- Create function for updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW."updatedAt" = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at trigger to relevant tables
CREATE TRIGGER update_user_updated_at BEFORE UPDATE ON "User"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_prompt_updated_at BEFORE UPDATE ON "Prompt"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_agent_updated_at BEFORE UPDATE ON "Agent"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sandbox_updated_at BEFORE UPDATE ON "SandboxSession"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_workflow_updated_at BEFORE UPDATE ON "Workflow"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_deployment_updated_at BEFORE UPDATE ON "Deployment"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create view for user statistics
CREATE OR REPLACE VIEW user_stats AS
SELECT 
    u.id,
    u.email,
    COUNT(DISTINCT p.id) as prompt_count,
    COUNT(DISTINCT a.id) as agent_count,
    COUNT(DISTINCT w.id) as workflow_count,
    COUNT(DISTINCT t.id) as test_run_count,
    u."createdAt"
FROM "User" u
LEFT JOIN "Prompt" p ON u.id = p."userId"
LEFT JOIN "Agent" a ON u.id = a."userId"
LEFT JOIN "Workflow" w ON u.id = w."userId"
LEFT JOIN "TestRun" t ON u.id = t."userId"
GROUP BY u.id;

-- Create view for execution metrics
CREATE OR REPLACE VIEW execution_metrics AS
SELECT 
    COALESCE(ae."agentId", tr."promptId") as resource_id,
    'AGENT' as resource_type,
    COUNT(*) as total_executions,
    AVG(ae.duration) as avg_duration,
    MAX(ae.duration) as max_duration,
    MIN(ae.duration) as min_duration,
    SUM(CASE WHEN ae.status = 'COMPLETED' THEN 1 ELSE 0 END)::FLOAT / COUNT(*) * 100 as success_rate
FROM "AgentExecution" ae
FULL OUTER JOIN "TestRun" tr ON false
WHERE ae.status IS NOT NULL
GROUP BY COALESCE(ae."agentId", tr."promptId");
