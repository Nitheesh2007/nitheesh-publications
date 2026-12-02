CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  mobile VARCHAR(10) UNIQUE,
  username VARCHAR(80) UNIQUE,
  email VARCHAR(160) UNIQUE,
  district VARCHAR(80) NOT NULL DEFAULT '',
  state VARCHAR(80) NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'reader' CHECK (role IN ('reader', 'admin')),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role_status ON users (role, status);
CREATE INDEX IF NOT EXISTS idx_users_location ON users (district, state);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users (created_at DESC);

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(60) UNIQUE NOT NULL,
  slug VARCHAR(80) UNIQUE NOT NULL,
  description VARCHAR(300) NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(220) UNIQUE NOT NULL,
  author VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(60) NOT NULL,
  cover_image_url TEXT NOT NULL DEFAULT '',
  cover_image_public_id TEXT NOT NULL DEFAULT '',
  publication_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'unpublished')),
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  download_count INTEGER NOT NULL DEFAULT 0,
  like_count INTEGER NOT NULL DEFAULT 0,
  average_rating NUMERIC(3, 1) NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_books_status_featured ON books (status, featured, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_books_status_category ON books (status, category);
CREATE INDEX IF NOT EXISTS idx_books_status_downloads ON books (status, download_count DESC);
CREATE INDEX IF NOT EXISTS idx_books_status_rating ON books (status, average_rating DESC);

CREATE TABLE IF NOT EXISTS book_editions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  language VARCHAR(20) NOT NULL CHECK (language IN ('English', 'Tamil')),
  file_url TEXT NOT NULL,
  public_id TEXT NOT NULL,
  file_size INTEGER NOT NULL CHECK (file_size > 0),
  file_format VARCHAR(16) NOT NULL DEFAULT 'pdf',
  original_name VARCHAR(255) NOT NULL DEFAULT '',
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (book_id, language)
);

CREATE INDEX IF NOT EXISTS idx_book_editions_language ON book_editions (language);

CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  reader_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (book_id, reader_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_book_status ON reviews (book_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_reader ON reviews (reader_id, created_at DESC);

CREATE TABLE IF NOT EXISTS likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  reader_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (book_id, reader_id)
);

CREATE INDEX IF NOT EXISTS idx_likes_reader ON likes (reader_id, created_at DESC);

CREATE TABLE IF NOT EXISTS downloads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  reader_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  language VARCHAR(20) NOT NULL CHECK (language IN ('English', 'Tamil')),
  downloaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_downloads_book ON downloads (book_id, downloaded_at DESC);
CREATE INDEX IF NOT EXISTS idx_downloads_reader ON downloads (reader_id, downloaded_at DESC);
CREATE INDEX IF NOT EXISTS idx_downloads_time ON downloads (downloaded_at DESC);

CREATE TABLE IF NOT EXISTS enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  mobile VARCHAR(10) NOT NULL,
  email VARCHAR(160) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries (status, created_at DESC);

CREATE TABLE IF NOT EXISTS active_sessions (
  session_id VARCHAR(64) PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_active_sessions_last_active ON active_sessions (last_active_at);

CREATE TABLE IF NOT EXISTS launch_ceremony (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  event_title VARCHAR(200) NOT NULL DEFAULT 'Grand First Book Launching Inauguration',
  ceremony_note TEXT NOT NULL DEFAULT 'We are happy to invite you to the ceremonial silk-ribbon cutting and official unveiling of the very first book by Nitheesh Publication.',
  chief_guest_name VARCHAR(120) NOT NULL DEFAULT 'Nitheesh Yuvaraj',
  chief_guest_title VARCHAR(160) NOT NULL DEFAULT 'Ribbon-Cutting & First Book Release',
  chief_guest_photo_url TEXT NOT NULL DEFAULT '',
  chief_guest_photo_public_id TEXT NOT NULL DEFAULT '',
  launch_date_time TIMESTAMPTZ NOT NULL DEFAULT '2026-12-25T09:00:00+05:30',
  book_id UUID REFERENCES books(id) ON DELETE SET NULL,
  ribbon_cut BOOLEAN NOT NULL DEFAULT FALSE,
  ribbon_cut_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
