ALTER TABLE parties
    ADD COLUMN IF NOT EXISTS media_crop_width integer NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS media_crop_height integer NOT NULL DEFAULT 0;
