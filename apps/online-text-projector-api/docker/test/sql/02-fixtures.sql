USE otp_database_test;

INSERT INTO users (uuid, username, password, email, permission)
VALUES (
    '00000000-0000-4000-8000-000000000001',
    'regression-member',
    '$2b$10$tSJbTBI1RT7a5YXOEbZZAehDreLwonjhgpSUh28V904awvti8VnJ.',
    'regression.member@example.test',
    'MEMBER'
);
