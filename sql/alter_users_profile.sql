ALTER TABLE users
ADD COLUMN job_title VARCHAR(150) NULL AFTER profile_image,
ADD COLUMN timezone VARCHAR(100) DEFAULT 'Asia/Bangkok' AFTER job_title;
