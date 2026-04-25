-- 📌 Création de la table des utilisateurs
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role VARCHAR(50) CHECK (role IN ('traveler', 'guide', 'admin')) DEFAULT 'traveler',
    profile_picture VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 📌 Création de la table des destinations
CREATE TABLE destinations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    city VARCHAR(255) NOT NULL,
    country VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    rating FLOAT CHECK (rating >= 0 AND rating <= 5),
    latitude FLOAT,
    longitude FLOAT,
    image_urls JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 📌 Création de la table des hôtels
CREATE TABLE hotels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    destination_id UUID REFERENCES destinations(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    price_per_night DECIMAL(10, 2) NOT NULL,
    rating FLOAT CHECK (rating >= 0 AND rating <= 5),
    amenities JSONB,
    image_urls JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 📌 Création de la table des restaurants
CREATE TABLE restaurants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    destination_id UUID REFERENCES destinations(id) ON DELETE CASCADE,
    cuisine_type VARCHAR(255),
    rating FLOAT CHECK (rating >= 0 AND rating <= 5),
    menu JSONB,
    image_urls JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 📌 Création de la table des tours & activités
CREATE TABLE tours (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    destination_id UUID REFERENCES destinations(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    duration VARCHAR(50),
    rating FLOAT CHECK (rating >= 0 AND rating <= 5),
    image_urls JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 📌 Création de la table des avis
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    entity_type VARCHAR(50) CHECK (entity_type IN ('destination', 'hotel', 'restaurant', 'tour')),
    entity_id UUID NOT NULL,
    rating FLOAT CHECK (rating >= 0 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 📌 Création de la table des réservations
CREATE TABLE reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    entity_type VARCHAR(50) CHECK (entity_type IN ('hotel', 'tour', 'activity')),
    entity_id UUID NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) CHECK (status IN ('pending', 'confirmed', 'canceled')) DEFAULT 'pending',
    payment_status VARCHAR(50) CHECK (payment_status IN ('paid', 'unpaid')) DEFAULT 'unpaid',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 📌 Création de la table des destinations recommandées
CREATE TABLE recommended_destinations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    destination_id UUID REFERENCES destinations(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    priority INT DEFAULT 1
);

-- 📌 Création de la table des articles de blog
CREATE TABLE blog_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    author_id UUID REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO users (id, name, email, password, role, profile_picture, created_at) VALUES
(gen_random_uuid(), 'John Doe', 'johndoe@example.com', 'hashedpassword123', 'traveler', 'john_profile.jpg', NOW()),
(gen_random_uuid(), 'Alice Smith', 'alice@example.com', 'hashedpassword456', 'guide', 'alice_profile.jpg', NOW()),
(gen_random_uuid(), 'Admin User', 'admin@example.com', 'adminpassword', 'admin', NULL, NOW());

INSERT INTO destinations (id, title, city, country, description, rating, latitude, longitude, image_urls, created_at) VALUES
(gen_random_uuid(), 'Chefchaouen', 'Chefchaouen', 'Morocco', 'The Blue City of Morocco, famous for its vibrant streets.', 4.8, 35.1688, -5.2636, '["chefchaouen1.jpg", "chefchaouen2.jpg"]', NOW()),
(gen_random_uuid(), 'Marrakech Medina', 'Marrakech', 'Morocco', 'A UNESCO World Heritage site with rich history and culture.', 4.7, 31.6315, -7.9892, '["marrakech1.jpg", "marrakech2.jpg"]', NOW()),
(gen_random_uuid(), 'Sahara Desert', 'Merzouga', 'Morocco', 'Experience camel trekking and desert camping under the stars.', 4.9, 30.3086, -3.9786, '["sahara1.jpg", "sahara2.jpg"]', NOW());

INSERT INTO hotels (id, name, destination_id, description, price_per_night, rating, amenities, image_urls, created_at) VALUES
(gen_random_uuid(), 'Riad Yasmine', (SELECT id FROM destinations WHERE title = 'Marrakech Medina'), 'A luxurious riad with a beautiful courtyard.', 120.00, 4.8, '["WiFi", "Pool", "Restaurant"]', '["riad_yasmine1.jpg", "riad_yasmine2.jpg"]', NOW()),
(gen_random_uuid(), 'Desert Camp Luxury', (SELECT id FROM destinations WHERE title = 'Sahara Desert'), 'Luxury tents in the heart of the Sahara Desert.', 250.00, 4.9, '["Camel Trek", "Dinner", "Live Music"]', '["desert_camp1.jpg", "desert_camp2.jpg"]', NOW());

INSERT INTO restaurants (id, name, destination_id, cuisine_type, rating, menu, image_urls, created_at) VALUES
(gen_random_uuid(), 'Le Jardin', (SELECT id FROM destinations WHERE title = 'Marrakech Medina'), 'Moroccan', 4.6, '["Tagine", "Couscous", "Mint Tea"]', '["lejardin1.jpg", "lejardin2.jpg"]', NOW()),
(gen_random_uuid(), 'Casa Hassan', (SELECT id FROM destinations WHERE title = 'Chefchaouen'), 'Mediterranean', 4.7, '["Grilled Fish", "Pastilla", "Harira Soup"]', '["casahassan1.jpg", "casahassan2.jpg"]', NOW());

INSERT INTO tours (id, title, destination_id, description, price, duration, rating, image_urls, created_at) VALUES
(gen_random_uuid(), 'Marrakech City Tour', (SELECT id FROM destinations WHERE title = 'Marrakech Medina'), 'A full-day guided tour of Marrakech Medina and souks.', 50.00, '1 Day', 4.8, '["citytour1.jpg", "citytour2.jpg"]', NOW()),
(gen_random_uuid(), 'Sahara Camel Trek', (SELECT id FROM destinations WHERE title = 'Sahara Desert'), 'A sunset camel ride with overnight desert camping.', 180.00, '2 Days', 4.9, '["camel_trek1.jpg", "camel_trek2.jpg"]', NOW());

INSERT INTO reviews (id, user_id, entity_type, entity_id, rating, comment, created_at) VALUES
(gen_random_uuid(), (SELECT id FROM users WHERE name = 'John Doe'), 'destination', (SELECT id FROM destinations WHERE title = 'Chefchaouen'), 5.0, 'Absolutely loved the blue streets of Chefchaouen!', NOW()),
(gen_random_uuid(), (SELECT id FROM users WHERE name = 'Alice Smith'), 'hotel', (SELECT id FROM hotels WHERE name = 'Riad Yasmine'), 4.5, 'Beautiful riad with great service!', NOW());

INSERT INTO reservations (id, user_id, entity_type, entity_id, price, status, payment_status, created_at) VALUES
(gen_random_uuid(), (SELECT id FROM users WHERE name = 'John Doe'), 'hotel', (SELECT id FROM hotels WHERE name = 'Riad Yasmine'), 120.00, 'confirmed', 'paid', NOW()),
(gen_random_uuid(), (SELECT id FROM users WHERE name = 'Alice Smith'), 'tour', (SELECT id FROM tours WHERE title = 'Sahara Camel Trek'), 180.00, 'pending', 'unpaid', NOW());

INSERT INTO recommended_destinations (id, destination_id, start_date, end_date, priority) VALUES
(gen_random_uuid(), (SELECT id FROM destinations WHERE title = 'Chefchaouen'), '2025-03-01', '2025-03-31', 1),
(gen_random_uuid(), (SELECT id FROM destinations WHERE title = 'Sahara Desert'), '2025-04-01', '2025-04-30', 2);

INSERT INTO blog_posts (id, title, content, author_id, created_at) VALUES
(gen_random_uuid(), 'Top 5 Hidden Gems in Morocco', 'Morocco has many hidden gems beyond the usual tourist spots...', (SELECT id FROM users WHERE name = 'Admin User'), NOW()),
(gen_random_uuid(), 'Best Time to Visit the Sahara Desert', 'The Sahara is a magical place, but when is the best time to visit?', (SELECT id FROM users WHERE name = 'Admin User'), NOW());

