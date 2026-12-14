-- ============================================================================
-- Project & Client Management System - Seed Data (realistic fictional data)
-- Run AFTER schema.sql
--
-- All demo users share the password:  password123
-- (bcrypt hash below, cost factor 10 — verified against "password123")
-- To use a different password, generate a hash with:
--   node server/scripts/hash.js "new-password"
-- and replace the hash in the INSERT below.
-- ============================================================================

USE project_management;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE notifications;
TRUNCATE TABLE activities;
TRUNCATE TABLE notes;
TRUNCATE TABLE payments;
TRUNCATE TABLE invoices;
TRUNCATE TABLE tasks;
TRUNCATE TABLE project_members;
TRUNCATE TABLE projects;
TRUNCATE TABLE clients;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- Users  (password for everyone: password123)
-- ----------------------------------------------------------------------------
INSERT INTO users (id, name, email, password, role, department, phone, status) VALUES
(1, 'Aisha Kapoor',   'admin@example.com',   '$2a$10$zix8hv1P27ekQ8.F6dV1TubTPy5kuRSrrNGPthucuSxbT8H6qw39G', 'admin',   'Operations',   '+1-202-555-0101', 'active'),
(2, 'Marcus Reyes',   'manager@example.com', '$2a$10$zix8hv1P27ekQ8.F6dV1TubTPy5kuRSrrNGPthucuSxbT8H6qw39G', 'manager', 'Delivery',     '+1-202-555-0102', 'active'),
(3, 'Elena Fischer',  'manager2@example.com','$2a$10$zix8hv1P27ekQ8.F6dV1TubTPy5kuRSrrNGPthucuSxbT8H6qw39G', 'manager', 'Delivery',     '+1-202-555-0103', 'active'),
(4, 'Sam Whitfield',  'member@example.com',  '$2a$10$zix8hv1P27ekQ8.F6dV1TubTPy5kuRSrrNGPthucuSxbT8H6qw39G', 'member',  'Engineering',  '+1-202-555-0104', 'active'),
(5, 'Priya Nair',     'priya@example.com',   '$2a$10$zix8hv1P27ekQ8.F6dV1TubTPy5kuRSrrNGPthucuSxbT8H6qw39G', 'member',  'Engineering',  '+1-202-555-0105', 'active'),
(6, 'Diego Santos',   'diego@example.com',   '$2a$10$zix8hv1P27ekQ8.F6dV1TubTPy5kuRSrrNGPthucuSxbT8H6qw39G', 'member',  'Design',       '+1-202-555-0106', 'active'),
(7, 'Hannah Brooks',  'hannah@example.com',  '$2a$10$zix8hv1P27ekQ8.F6dV1TubTPy5kuRSrrNGPthucuSxbT8H6qw39G', 'member',  'QA',           '+1-202-555-0107', 'active');

-- ----------------------------------------------------------------------------
-- Clients
-- ----------------------------------------------------------------------------
INSERT INTO clients (id, company_name, contact_person, email, phone, website, industry, address, city, state, country, status, notes, created_by) VALUES
(1, 'Northwind Traders',     'Julia Meyer',    'julia@northwind.example',   '+1-415-555-0110', 'https://northwind.example',   'Retail',        '120 Market St',   'San Francisco', 'CA', 'USA',     'active',    'Long-term retail client, quarterly roadmap reviews.', 1),
(2, 'Acme Robotics',         'Owen Clarke',    'owen@acmerobotics.example', '+1-408-555-0111', 'https://acmerobotics.example','Manufacturing', '55 Innovation Way','San Jose',      'CA', 'USA',     'active',    'Building an internal MES portal.', 1),
(3, 'BlueLeaf Health',       'Dr. Nina Patel', 'nina@blueleaf.example',     '+1-617-555-0112', 'https://blueleaf.example',    'Healthcare',    '9 Longwood Ave', 'Boston',        'MA', 'USA',     'active',    'HIPAA-sensitive project, needs audit logging.', 2),
(4, 'Coral Fintech',         'Bruno Alves',    'bruno@coralfin.example',    '+44-20-7946-0113','https://coralfin.example',    'Finance',       '1 Canary Wharf', 'London',        '',   'UK',      'active',    'Payments dashboard revamp.', 2),
(5, 'Summit Outdoors',       'Karen Holt',     'karen@summit.example',      '+1-303-555-0114', 'https://summit.example',      'E-commerce',    '400 Alpine Rd',  'Denver',        'CO', 'USA',     'lead',      'Evaluating us for a Shopify headless build.', 3),
(6, 'Vertex Media',          'Leo Nakamura',   'leo@vertexmedia.example',   '+1-310-555-0115', 'https://vertexmedia.example', 'Media',         '7 Sunset Blvd',  'Los Angeles',   'CA', 'USA',     'inactive',  'Paused engagement, budget freeze Q1.', 3),
(7, 'GreenGrid Energy',      'Sofia Ionescu',  'sofia@greengrid.example',   '+49-30-5555-0116','https://greengrid.example',   'Energy',        '22 Solar Allee', 'Berlin',        '',   'Germany', 'active',    'IoT telemetry ingestion platform.', 1),
(8, 'Harbor Logistics',      'Grant Miller',   'grant@harborlog.example',   '+1-206-555-0117', 'https://harborlog.example',   'Logistics',     '88 Port Access', 'Seattle',       'WA', 'USA',     'completed', 'Fleet tracking project delivered 2025.', 2);

-- ----------------------------------------------------------------------------
-- Projects
-- ----------------------------------------------------------------------------
INSERT INTO projects (id, name, client_id, description, manager_id, start_date, deadline, budget, status, priority, progress, created_by) VALUES
(1,  'Northwind Loyalty Platform',   1, 'Customer loyalty and rewards platform with points engine and mobile app.', 2, DATE_SUB(CURDATE(), INTERVAL 60 DAY), DATE_ADD(CURDATE(), INTERVAL 40 DAY), 120000.00, 'in_progress', 'high',     55, 1),
(2,  'Acme MES Portal',              2, 'Manufacturing execution system portal for shop-floor operators.',          2, DATE_SUB(CURDATE(), INTERVAL 90 DAY), DATE_ADD(CURDATE(), INTERVAL 15 DAY),  95000.00, 'in_progress', 'critical', 70, 1),
(3,  'BlueLeaf Patient Portal',      3, 'Secure patient portal with appointment scheduling and messaging.',         3, DATE_SUB(CURDATE(), INTERVAL 30 DAY), DATE_ADD(CURDATE(), INTERVAL 75 DAY), 150000.00, 'in_progress', 'high',     30, 2),
(4,  'Coral Payments Dashboard',     4, 'Real-time payments analytics dashboard for finance operations teams.',      3, DATE_SUB(CURDATE(), INTERVAL 20 DAY), DATE_ADD(CURDATE(), INTERVAL 50 DAY),  80000.00, 'planning',    'medium',   10, 2),
(5,  'Summit Headless Storefront',   5, 'Headless commerce storefront migration with CMS integration.',              3, DATE_ADD(CURDATE(), INTERVAL 10 DAY), DATE_ADD(CURDATE(), INTERVAL 100 DAY), 60000.00, 'planning',    'medium',    0, 3),
(6,  'Vertex Content Hub',           6, 'Editorial content management hub with scheduling and approvals.',           2, DATE_SUB(CURDATE(), INTERVAL 120 DAY),DATE_SUB(CURDATE(), INTERVAL 10 DAY), 45000.00, 'on_hold',     'low',      40, 1),
(7,  'GreenGrid Telemetry Platform', 7, 'IoT telemetry ingestion, storage and visualization platform.',             2, DATE_SUB(CURDATE(), INTERVAL 45 DAY), DATE_ADD(CURDATE(), INTERVAL 60 DAY), 135000.00, 'in_progress', 'high',     45, 1),
(8,  'Harbor Fleet Tracking',        8, 'GPS fleet tracking and route optimization system.',                        2, DATE_SUB(CURDATE(), INTERVAL 300 DAY),DATE_SUB(CURDATE(), INTERVAL 120 DAY),110000.00, 'completed',   'medium',  100, 1),
(9,  'Northwind Analytics Revamp',   1, 'Rebuild of the internal analytics warehouse and BI dashboards.',            3, DATE_SUB(CURDATE(), INTERVAL 15 DAY), DATE_ADD(CURDATE(), INTERVAL 5 DAY),   70000.00, 'in_progress', 'critical', 65, 1),
(10, 'Acme Mobile Companion App',    2, 'Companion mobile app for MES portal notifications and approvals.',          2, DATE_ADD(CURDATE(), INTERVAL 5 DAY),  DATE_ADD(CURDATE(), INTERVAL 95 DAY),  55000.00, 'planning',    'medium',    0, 1);

-- ----------------------------------------------------------------------------
-- Project members
-- ----------------------------------------------------------------------------
INSERT INTO project_members (project_id, user_id, role_in_project) VALUES
(1, 4, 'Frontend Developer'), (1, 5, 'Backend Developer'), (1, 6, 'UI/UX Designer'), (1, 7, 'QA Engineer'),
(2, 5, 'Lead Developer'), (2, 4, 'Frontend Developer'), (2, 7, 'QA Engineer'),
(3, 6, 'UI/UX Designer'), (3, 5, 'Backend Developer'), (3, 4, 'Frontend Developer'),
(4, 4, 'Frontend Developer'), (4, 6, 'UI/UX Designer'),
(6, 6, 'UI/UX Designer'), (6, 7, 'QA Engineer'),
(7, 5, 'Backend Developer'), (7, 4, 'Frontend Developer'), (7, 7, 'QA Engineer'),
(8, 5, 'Backend Developer'), (8, 7, 'QA Engineer'),
(9, 5, 'Data Engineer'), (9, 4, 'Frontend Developer'), (9, 6, 'UI/UX Designer'),
(10, 4, 'Mobile Developer'), (10, 6, 'UI/UX Designer');

-- ----------------------------------------------------------------------------
-- Tasks (35)
-- ----------------------------------------------------------------------------
INSERT INTO tasks (name, description, project_id, assigned_to, priority, status, due_date, estimated_hours, actual_hours, progress, created_by) VALUES
('Design points engine schema',        'ERD and rules for earning/redeeming points.',        1, 5, 'high',     'completed',   DATE_SUB(CURDATE(), INTERVAL 30 DAY), 16, 18, 100, 2),
('Build rewards catalog UI',            'Grid + filters for the rewards catalog.',            1, 4, 'medium',   'in_progress', DATE_ADD(CURDATE(), INTERVAL 7 DAY),  24, 12, 45,  2),
('Loyalty mobile onboarding flow',      'Sign-up and tier explanation screens.',              1, 6, 'medium',   'review',      DATE_ADD(CURDATE(), INTERVAL 3 DAY),  20, 19, 90,  2),
('Points expiry batch job',             'Nightly job to expire stale points.',                1, 5, 'high',     'todo',        DATE_ADD(CURDATE(), INTERVAL 14 DAY), 10, 0,  0,   2),
('QA regression: earning rules',        'Full regression pass on earning rules.',             1, 7, 'medium',   'todo',        DATE_ADD(CURDATE(), INTERVAL 20 DAY), 12, 0,  0,   2),
('Operator dashboard layout',           'Shop-floor operator home screen.',                   2, 4, 'high',     'completed',   DATE_SUB(CURDATE(), INTERVAL 40 DAY), 18, 20, 100, 2),
('Work order API integration',          'Integrate with Acme ERP work order endpoints.',      2, 5, 'critical', 'in_progress', DATE_ADD(CURDATE(), INTERVAL 2 DAY),  30, 22, 60,  2),
('Downtime tracking module',            'Capture and categorize machine downtime.',           2, 5, 'high',     'in_progress', DATE_ADD(CURDATE(), INTERVAL 6 DAY),  26, 10, 35,  2),
('Barcode scanner support',             'Wedge scanner + camera scanning.',                   2, 4, 'medium',   'review',      DATE_ADD(CURDATE(), INTERVAL 1 DAY),  14, 13, 85,  2),
('MES portal load test',                'k6 load test at 500 concurrent operators.',          2, 7, 'high',     'todo',        DATE_ADD(CURDATE(), INTERVAL 9 DAY),  10, 0,  0,   2),
('Patient auth & SSO',                  'OAuth2 + hospital SSO integration.',                 3, 5, 'critical', 'in_progress', DATE_ADD(CURDATE(), INTERVAL 12 DAY), 28, 8,  25,  3),
('Appointment scheduling UI',           'Calendar-based booking flow.',                       3, 4, 'high',     'todo',        DATE_ADD(CURDATE(), INTERVAL 25 DAY), 32, 0,  0,   3),
('Secure messaging design',             'HIPAA-compliant messaging UX.',                      3, 6, 'high',     'in_progress', DATE_ADD(CURDATE(), INTERVAL 10 DAY), 20, 6,  30,  3),
('Audit logging service',               'Immutable audit trail for PHI access.',              3, 5, 'critical', 'todo',        DATE_ADD(CURDATE(), INTERVAL 18 DAY), 22, 0,  0,   3),
('Payments data model',                 'Model transactions, settlements, disputes.',         4, 5, 'medium',   'in_progress', DATE_ADD(CURDATE(), INTERVAL 15 DAY), 18, 4,  20,  3),
('Dashboard wireframes',                'Low-fi wireframes for 4 dashboard views.',           4, 6, 'medium',   'completed',   DATE_SUB(CURDATE(), INTERVAL 5 DAY),  12, 11, 100, 3),
('Realtime feed spike',                 'Evaluate SSE vs websockets for live feed.',          4, 4, 'low',      'todo',        DATE_ADD(CURDATE(), INTERVAL 22 DAY), 8,  0,  0,   3),
('Storefront tech assessment',          'Assess current Shopify theme + APIs.',               5, 4, 'medium',   'todo',        DATE_ADD(CURDATE(), INTERVAL 20 DAY), 12, 0,  0,   3),
('CMS content model',                   'Define content types and relations.',                5, 6, 'medium',   'todo',        DATE_ADD(CURDATE(), INTERVAL 28 DAY), 14, 0,  0,   3),
('Editorial workflow states',           'Draft -> review -> scheduled -> published.',         6, 6, 'low',      'in_progress', DATE_SUB(CURDATE(), INTERVAL 2 DAY),  16, 9,  50,  2),
('Content approvals API',               'Approval routing + notifications.',                  6, 5, 'low',      'todo',        DATE_ADD(CURDATE(), INTERVAL 4 DAY),  18, 0,  0,   2),
('Telemetry ingestion pipeline',        'MQTT -> queue -> time-series store.',                7, 5, 'high',     'in_progress', DATE_ADD(CURDATE(), INTERVAL 8 DAY),  36, 20, 55,  2),
('Device registry service',             'Register, provision and revoke devices.',            7, 5, 'high',     'completed',   DATE_SUB(CURDATE(), INTERVAL 10 DAY), 24, 25, 100, 2),
('Telemetry dashboards',                'Grafana-style charts for site operators.',           7, 4, 'medium',   'in_progress', DATE_ADD(CURDATE(), INTERVAL 16 DAY), 28, 12, 40,  2),
('Alerting rules engine',               'Threshold + anomaly alerts.',                        7, 5, 'high',     'todo',        DATE_ADD(CURDATE(), INTERVAL 24 DAY), 20, 0,  0,   2),
('Telemetry platform QA',               'End-to-end test with simulated fleet.',              7, 7, 'medium',   'todo',        DATE_ADD(CURDATE(), INTERVAL 30 DAY), 16, 0,  0,   2),
('Fleet map view',                      'Live map with vehicle clustering.',                  8, 4, 'medium',   'completed',   DATE_SUB(CURDATE(), INTERVAL 200 DAY),24, 26, 100, 2),
('Route optimization engine',           'VRP solver for daily routes.',                       8, 5, 'high',     'completed',   DATE_SUB(CURDATE(), INTERVAL 180 DAY),40, 44, 100, 2),
('Fleet tracking UAT',                  'Client UAT sign-off.',                               8, 7, 'medium',   'completed',   DATE_SUB(CURDATE(), INTERVAL 130 DAY),12, 12, 100, 2),
('Warehouse schema migration',          'Migrate legacy star schema.',                        9, 5, 'critical', 'in_progress', DATE_ADD(CURDATE(), INTERVAL 2 DAY),  30, 22, 70,  3),
('BI dashboard rebuild',                'Rebuild 12 executive dashboards.',                   9, 4, 'high',     'in_progress', DATE_ADD(CURDATE(), INTERVAL 3 DAY),  34, 20, 60,  3),
('Data quality checks',                 'Automated freshness + null checks.',                 9, 6, 'medium',   'review',      DATE_ADD(CURDATE(), INTERVAL 1 DAY),  16, 14, 85,  3),
('Analytics cutover plan',              'Runbook for production cutover.',                    9, 5, 'high',     'todo',        DATE_ADD(CURDATE(), INTERVAL 4 DAY),  10, 0,  0,   3),
('Mobile app UX concepts',              'Concept screens for companion app.',                10, 6, 'medium',   'todo',        DATE_ADD(CURDATE(), INTERVAL 15 DAY), 18, 0,  0,   1),
('Push notification service',           'FCM/APNs integration design.',                      10, 4, 'medium',   'todo',        DATE_ADD(CURDATE(), INTERVAL 20 DAY), 16, 0,  0,   1),
('Overdue: legacy bug triage',          'Triage backlog of legacy defects.',                  6, 7, 'medium',   'todo',        DATE_SUB(CURDATE(), INTERVAL 6 DAY),  8,  0,  0,   2);

-- ----------------------------------------------------------------------------
-- Invoices (12)
-- ----------------------------------------------------------------------------
INSERT INTO invoices (id, invoice_number, client_id, project_id, invoice_date, due_date, amount, amount_paid, status, notes, created_by) VALUES
(1,  'INV-2026-0001', 1, 1, DATE_SUB(CURDATE(), INTERVAL 55 DAY), DATE_SUB(CURDATE(), INTERVAL 25 DAY), 40000.00, 40000.00, 'paid',          'Milestone 1 - discovery & design.', 1),
(2,  'INV-2026-0002', 1, 1, DATE_SUB(CURDATE(), INTERVAL 20 DAY), DATE_ADD(CURDATE(), INTERVAL 10 DAY), 40000.00, 15000.00, 'partially_paid','Milestone 2 - core build.', 1),
(3,  'INV-2026-0003', 2, 2, DATE_SUB(CURDATE(), INTERVAL 80 DAY), DATE_SUB(CURDATE(), INTERVAL 50 DAY), 47500.00, 47500.00, 'paid',          'Phase 1 delivery.', 1),
(4,  'INV-2026-0004', 2, 2, DATE_SUB(CURDATE(), INTERVAL 15 DAY), DATE_SUB(CURDATE(), INTERVAL 1 DAY),  30000.00, 0.00,     'overdue',       'Phase 2 progress billing.', 1),
(5,  'INV-2026-0005', 3, 3, DATE_SUB(CURDATE(), INTERVAL 25 DAY), DATE_ADD(CURDATE(), INTERVAL 5 DAY),  50000.00, 0.00,     'sent',          'Kickoff + auth milestone.', 2),
(6,  'INV-2026-0006', 4, 4, DATE_SUB(CURDATE(), INTERVAL 10 DAY), DATE_ADD(CURDATE(), INTERVAL 20 DAY), 20000.00, 0.00,     'sent',          'Discovery phase.', 2),
(7,  'INV-2026-0007', 7, 7, DATE_SUB(CURDATE(), INTERVAL 40 DAY), DATE_SUB(CURDATE(), INTERVAL 10 DAY), 45000.00, 45000.00, 'paid',          'Ingestion pipeline milestone.', 1),
(8,  'INV-2026-0008', 7, 7, DATE_SUB(CURDATE(), INTERVAL 5 DAY),  DATE_ADD(CURDATE(), INTERVAL 25 DAY), 45000.00, 20000.00, 'partially_paid','Dashboards milestone.', 1),
(9,  'INV-2025-0044', 8, 8, DATE_SUB(CURDATE(), INTERVAL 200 DAY),DATE_SUB(CURDATE(), INTERVAL 170 DAY),55000.00, 55000.00, 'paid',          'Final delivery.', 1),
(10, 'INV-2025-0045', 8, 8, DATE_SUB(CURDATE(), INTERVAL 140 DAY),DATE_SUB(CURDATE(), INTERVAL 110 DAY),55000.00, 55000.00, 'paid',          'Support retainer.', 1),
(11, 'INV-2026-0009', 1, 9, DATE_SUB(CURDATE(), INTERVAL 12 DAY), DATE_ADD(CURDATE(), INTERVAL 18 DAY), 35000.00, 0.00,     'sent',          'Analytics revamp - phase 1.', 1),
(12, 'INV-2026-0010', 6, 6, DATE_SUB(CURDATE(), INTERVAL 60 DAY), DATE_SUB(CURDATE(), INTERVAL 30 DAY), 22500.00, 10000.00, 'overdue',       'Content hub - paused, partial billing.', 1);

-- ----------------------------------------------------------------------------
-- Payments
-- ----------------------------------------------------------------------------
INSERT INTO payments (invoice_id, amount, payment_date, method, reference, notes, recorded_by) VALUES
(1, 40000.00, DATE_SUB(CURDATE(), INTERVAL 24 DAY), 'bank_transfer', 'TXN-NW-1001', 'Paid in full', 1),
(2, 15000.00, DATE_SUB(CURDATE(), INTERVAL 8 DAY),  'bank_transfer', 'TXN-NW-1002', 'Partial payment', 1),
(3, 47500.00, DATE_SUB(CURDATE(), INTERVAL 48 DAY), 'bank_transfer', 'TXN-ACME-2001', 'Phase 1 cleared', 1),
(7, 45000.00, DATE_SUB(CURDATE(), INTERVAL 9 DAY),  'bank_transfer', 'TXN-GG-3001', 'Milestone paid', 1),
(8, 20000.00, DATE_SUB(CURDATE(), INTERVAL 2 DAY),  'credit_card',   'TXN-GG-3002', 'Partial', 1),
(9, 55000.00, DATE_SUB(CURDATE(), INTERVAL 169 DAY),'bank_transfer', 'TXN-HB-4001', 'Final delivery paid', 1),
(10,55000.00, DATE_SUB(CURDATE(), INTERVAL 109 DAY),'bank_transfer', 'TXN-HB-4002', 'Retainer paid', 1),
(12,10000.00, DATE_SUB(CURDATE(), INTERVAL 40 DAY), 'cheque',        'CHQ-VX-5001', 'Partial before pause', 1);

-- ----------------------------------------------------------------------------
-- Notes
-- ----------------------------------------------------------------------------
INSERT INTO notes (entity_type, entity_id, body, created_by) VALUES
('client',  1, 'Julia prefers Monday morning status calls. Escalation contact is her VP of Product.', 2),
('client',  3, 'All data handling must follow HIPAA. No PHI in screenshots or tickets.', 3),
('client',  5, 'Budget approval expected end of month. Keep proposal warm.', 3),
('project', 1, 'Points engine performance target: < 50ms p95 for balance lookups.', 2),
('project', 2, 'Client ERP team only available Tue/Thu for integration questions.', 5),
('project', 2, 'Load test environment provisioned in AWS eu-west-1.', 7),
('project', 3, 'Security review scheduled with client CISO before go-live.', 3),
('project', 7, 'MQTT broker credentials rotated. See vault path secret/greengrid/mqtt.', 5),
('project', 9, 'Cutover window agreed: Saturday 02:00-06:00 UTC.', 3);

-- ----------------------------------------------------------------------------
-- Activities
-- ----------------------------------------------------------------------------
INSERT INTO activities (user_id, action, entity_type, entity_id, description, created_at) VALUES
(1, 'client.created',       'client',  1, 'Aisha Kapoor added client Northwind Traders',                  DATE_SUB(NOW(), INTERVAL 61 DAY)),
(1, 'project.created',      'project', 1, 'Aisha Kapoor created project Northwind Loyalty Platform',      DATE_SUB(NOW(), INTERVAL 60 DAY)),
(2, 'task.created',         'task',    1, 'Marcus Reyes created task Design points engine schema',        DATE_SUB(NOW(), INTERVAL 45 DAY)),
(5, 'task.status_changed',  'task',    1, 'Priya Nair moved task Design points engine schema to completed',DATE_SUB(NOW(), INTERVAL 30 DAY)),
(1, 'payment.recorded',     'invoice', 1, 'Aisha Kapoor recorded a $40,000.00 payment on INV-2026-0001',  DATE_SUB(NOW(), INTERVAL 24 DAY)),
(2, 'member.assigned',      'project', 2, 'Marcus Reyes assigned Priya Nair to Acme MES Portal',          DATE_SUB(NOW(), INTERVAL 85 DAY)),
(3, 'project.created',      'project', 3, 'Elena Fischer created project BlueLeaf Patient Portal',        DATE_SUB(NOW(), INTERVAL 30 DAY)),
(3, 'invoice.created',      'invoice', 5, 'Elena Fischer created invoice INV-2026-0005',                  DATE_SUB(NOW(), INTERVAL 25 DAY)),
(4, 'note.added',           'project', 2, 'Sam Whitfield added a note to Acme MES Portal',                DATE_SUB(NOW(), INTERVAL 20 DAY)),
(1, 'payment.recorded',     'invoice', 8, 'Aisha Kapoor recorded a $20,000.00 payment on INV-2026-0008',  DATE_SUB(NOW(), INTERVAL 2 DAY)),
(2, 'task.status_changed',  'task',    23,'Priya Nair moved task Device registry service to completed',   DATE_SUB(NOW(), INTERVAL 10 DAY)),
(3, 'project.updated',      'project', 9, 'Elena Fischer updated progress on Northwind Analytics Revamp',  DATE_SUB(NOW(), INTERVAL 1 DAY)),
(1, 'auth.login',           'user',    1, 'Aisha Kapoor logged in',                                       DATE_SUB(NOW(), INTERVAL 3 HOUR)),
(2, 'auth.login',           'user',    2, 'Marcus Reyes logged in',                                       DATE_SUB(NOW(), INTERVAL 5 HOUR));

-- ----------------------------------------------------------------------------
-- Notifications
-- ----------------------------------------------------------------------------
INSERT INTO notifications (user_id, type, title, message, link, is_read, created_at) VALUES
(4, 'task_assigned',            'New task assigned',        'You were assigned "Barcode scanner support"',            '/tasks', 0, DATE_SUB(NOW(), INTERVAL 2 DAY)),
(5, 'task_deadline',            'Task due soon',            '"Work order API integration" is due in 2 days',          '/tasks', 0, DATE_SUB(NOW(), INTERVAL 6 HOUR)),
(5, 'task_overdue',             'Task overdue',            '"Editorial workflow states" is overdue',                 '/tasks', 0, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 'invoice_overdue',          'Invoice overdue',         'INV-2026-0004 for Acme Robotics is overdue',             '/invoices', 0, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(1, 'payment_received',         'Payment received',        '$20,000.00 received for INV-2026-0008',                  '/invoices', 1, DATE_SUB(NOW(), INTERVAL 2 DAY)),
(3, 'project_deadline',         'Project deadline soon',   'Northwind Analytics Revamp is due in 5 days',            '/projects', 0, DATE_SUB(NOW(), INTERVAL 3 HOUR)),
(4, 'project_assigned',         'Added to project',        'You were added to GreenGrid Telemetry Platform',         '/projects', 1, DATE_SUB(NOW(), INTERVAL 40 DAY)),
(7, 'task_assigned',            'New task assigned',        'You were assigned "MES portal load test"',               '/tasks', 0, DATE_SUB(NOW(), INTERVAL 4 DAY));

-- ----------------------------------------------------------------------------
-- Recalculate invoice statuses is handled by the app; seed values above are
-- already consistent with their payments.
-- ----------------------------------------------------------------------------
