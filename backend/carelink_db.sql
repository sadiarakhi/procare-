-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Mar 07, 2026 at 07:54 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `carelink_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `appointments`
--

CREATE TABLE `appointments` (
  `id` int(11) NOT NULL,
  `patient_id` int(11) DEFAULT NULL,
  `patient_name` varchar(255) DEFAULT NULL,
  `service_fee` decimal(10,2) DEFAULT NULL,
  `nurse_id` int(11) DEFAULT NULL,
  `appointment_date` datetime DEFAULT NULL,
  `status` varchar(20) DEFAULT NULL,
  `nurse_amount` decimal(10,2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `appointments`
--

INSERT INTO `appointments` (`id`, `patient_id`, `patient_name`, `service_fee`, `nurse_id`, `appointment_date`, `status`, `nurse_amount`) VALUES
(1, 1, NULL, NULL, 2, '2026-03-04 02:30:50', 'cancelled', NULL),
(2, 1, NULL, NULL, 2, '2025-08-28 14:00:00', 'pending', NULL),
(3, 1, NULL, NULL, 3, '2025-10-06 08:20:10', 'pending', NULL),
(4, 3, NULL, NULL, 6, '2025-10-13 09:42:50', 'approved', NULL),
(5, 3, NULL, NULL, 28, '2025-10-14 10:59:30', 'pending', NULL),
(6, 87, NULL, NULL, 5, '2026-03-06 02:30:50', 'rescheduled', NULL),
(8, 31, 'Rahim Uddin', 1000.00, 93, NULL, 'approved', 700.00),
(9, 26, 'Karim Shekh', 2000.00, 93, NULL, 'pending', 1400.00),
(10, 94, NULL, 2000.00, 93, '0000-00-00 00:00:00', 'paid', 1400.00),
(11, 94, NULL, 3000.00, 93, '2026-05-05 02:30:30', 'paid', 2100.00),
(12, 94, NULL, 1500.00, 93, '2026-06-03 03:50:30', 'pending', 1050.00),
(13, 95, NULL, 2500.00, 93, '2026-03-06 04:05:50', 'approved', 1750.00),
(14, 95, NULL, 5000.00, 97, '2026-03-06 06:33:50', 'paid', 3500.00),
(15, 95, NULL, 5000.00, 97, '2026-06-03 06:40:50', 'paid', 3500.00);

-- --------------------------------------------------------

--
-- Table structure for table `blogs`
--

CREATE TABLE `blogs` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `excerpt` text DEFAULT NULL,
  `category` varchar(50) DEFAULT NULL,
  `fullContent` text DEFAULT NULL,
  `date` datetime DEFAULT NULL,
  `image` varchar(255) DEFAULT NULL,
  `author_id` int(11) DEFAULT NULL,
  `status` enum('draft','published') DEFAULT 'draft',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `blogs`
--

INSERT INTO `blogs` (`id`, `title`, `content`, `excerpt`, `category`, `fullContent`, `date`, `image`, `author_id`, `status`, `created_at`, `updated_at`) VALUES
(1, 'Sample Blog Post', '<p>This is a sample blog post.</p>', 'A short excerpt for a sample post.', 'foods', '<p>This is the full content of the sample blog post, with more details and rich HTML.</p>', '2025-08-26 00:00:00', 'linear-gradient(135deg, #667eea, #764ba2)', 3, 'published', '2025-08-26 17:45:28', '2025-08-27 17:23:19'),
(2, 'Sample Blog Post', '<p>This is a sample blog post.</p>', 'A short excerpt for a sample post.', 'Health', '<p>This is the full content of the sample blog post, with more details and rich HTML.</p>', '2025-08-13 00:00:00', '/uploads/534811058_746188531673988_5082958973330466817_n.jpg', 2, 'published', '2025-08-27 16:02:17', '2025-08-27 17:05:24'),
(3, 'Sample Blog Post', 'This is a sample blog post.', 'A short excerpt for a sample post.', 'Health', 'This is the full content of the sample blog post, with more details and rich HTML.', '2025-08-27 00:00:00', 'linear-gradient(135deg, #a1c4fd, #c2e9fb)', 1, 'published', '2025-08-27 17:25:35', '2025-08-27 17:25:35'),
(4, 'Sample Blog Post', 'This is a sample blog post.', 'A short excerpt for a sample post.', 'Health', 'This is the full content of the sample blog post, with more details and rich HTML.', '2025-08-27 00:00:00', 'linear-gradient(135deg, #a1c4fd, #c2e9fb)', 1, 'published', '2025-08-27 17:25:38', '2025-08-27 17:25:38'),
(5, 'Sample Blog Post', 'This is a sample blog post.', 'A short excerpt for a sample post.', 'Health', 'This is the full content of the sample blog post, with more details and rich HTML.', '2025-08-27 00:00:00', 'linear-gradient(135deg, #a1c4fd, #c2e9fb)', 1, 'published', '2025-08-27 17:25:40', '2025-08-27 17:25:40'),
(6, 'Sample Blog Post', 'This is a sample blog post.', 'A short excerpt for a sample post.', 'Health', 'This is the full content of the sample blog post, with more details and rich HTML.', '2025-08-27 00:00:00', 'linear-gradient(135deg, #a1c4fd, #c2e9fb)', 1, 'published', '2025-08-27 17:25:43', '2025-08-27 17:25:43'),
(7, 'Sample Blog Post', '<p>This is a sample blog post created for demonstration purposes.</p>', 'A sample blog post for demonstration', 'General', NULL, NULL, NULL, 1, 'published', '2026-03-05 20:36:31', '2026-03-05 20:36:31'),
(8, 'hjhhkhl', '<p>fgdjkll</p>', 'senior doctor', 'medichine', '<p>rakhi</p>', '2026-05-06 00:00:00', '/uploads/9.png', 30, 'published', '2026-03-05 20:44:48', '2026-03-05 20:44:48'),
(9, 'Sample Blog Post', '<p>This is a sample blog post created for demonstration purposes.</p>', 'A sample blog post for demonstration', 'General', NULL, NULL, NULL, 1, 'published', '2026-03-06 00:44:15', '2026-03-06 00:44:15');

-- --------------------------------------------------------

--
-- Table structure for table `contact_messages`
--

CREATE TABLE `contact_messages` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `service_needed` varchar(100) DEFAULT NULL,
  `message` text DEFAULT NULL,
  `status` enum('new','read','replied') DEFAULT 'new',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `contact_messages`
--

INSERT INTO `contact_messages` (`id`, `name`, `email`, `phone`, `service_needed`, `message`, `status`, `created_at`) VALUES
(1, 'Wahida', 'wahida@gmail.com', '01517844646', 'oxygen-cylinder', 'urgent', 'new', '2025-10-14 18:38:16'),
(2, 'najima', 'najima@gmail.com', '01715599660', 'skilled-nursing', 'needed', 'new', '2025-10-14 20:13:03'),
(3, 'luba', 'luba@gmail.com', '01234566780', 'home-care', 'fhfjfkk', 'new', '2026-02-27 21:52:10'),
(4, 'ruhi', 'ruhi@gmail.com', '01234567800', 'skilled-nursing', 'gjhgjk', 'new', '2026-02-27 22:17:45'),
(5, 'tuhi', 'tuhi@gmil.com', '02234567890', 'home-care', 'fhgjh', 'new', '2026-03-01 19:14:54'),
(6, 'ruhi', 'ruhi@gmail.com', '01234567890', 'skilled-nursing', 'ghjkk', 'new', '2026-03-01 19:26:07'),
(7, 'fuhad', 'fuhad@gmail.com', '02345678900', 'home-care', 'jhk', 'new', '2026-03-03 19:48:11'),
(8, 'ruhi', 'ruhi@gmail.com', '01234567890', 'home-care', 'needed', 'new', '2026-03-06 00:48:32');

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `id` int(11) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  `message` text NOT NULL,
  `type` enum('payment','appointment','system') DEFAULT 'system',
  `is_read` tinyint(1) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`data`)),
  `is_sent` tinyint(1) DEFAULT 0,
  `sent_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `notifications`
--

INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `is_read`, `created_at`, `data`, `is_sent`, `sent_at`) VALUES
(1, 3, 'Payment Successful', 'Your payment of $15000 for appointment #6 has been completed successfully.', 'payment', 0, '2025-10-13 15:43:13', NULL, 0, NULL),
(2, 3, 'Payment Successful', 'Your payment of $1500 for appointment #5 has been completed successfully.', 'payment', 0, '2025-10-14 17:00:56', NULL, 0, NULL),
(3, 3, 'New User Created', 'Admin created wahida (patient) - Email: wahida@gmail.com', 'system', 0, '2025-11-13 08:46:25', NULL, 0, NULL),
(4, 3, 'New User Created', 'Admin created rifat (patient) - Email: rifat@gmail.com', 'system', 0, '2025-11-13 16:52:37', NULL, 0, NULL),
(5, 3, 'New patient Registered', 'Taiba (taiba@gmail.com) has registered.', '', 0, '2026-02-25 14:22:59', NULL, 0, NULL),
(6, 3, 'New patient Registered', 'Priti (priti@gmail.com) has registered.', 'system', 0, '2026-02-27 19:42:34', NULL, 0, NULL),
(7, 3, 'New patient Registered', 'Kriti (kriti@gmail.com) has registered.', 'system', 0, '2026-02-27 19:43:45', NULL, 0, NULL),
(8, 3, 'New nurse Registered', 'Rifa (rifa@gmail.com) has registered.', 'system', 0, '2026-02-27 19:50:39', NULL, 0, NULL),
(9, 3, 'New admin Registered', 'Admin (test@test.com) has registered.', 'system', 0, '2026-02-27 21:34:30', NULL, 0, NULL),
(10, 3, 'New Contact Message from luba', 'Service: home-care | Message: fhfjfkk...', 'system', 0, '2026-02-27 21:52:10', NULL, 0, NULL),
(11, 3, 'New Contact Message from ruhi', 'Service: skilled-nursing | Message: gjhgjk...', 'system', 0, '2026-02-27 22:17:45', NULL, 0, NULL),
(12, 3, 'New patient Registered', 'puki (puki@gmail.com) has registered.', 'system', 0, '2026-02-27 22:19:36', NULL, 0, NULL),
(13, 3, 'New nurse Registered', 'nurse12 (nu@gmail.com) has registered.', 'system', 0, '2026-02-27 22:22:30', NULL, 0, NULL),
(14, 3, 'New Contact Message from ruhi', 'Service: skilled-nursing | Message: ghjkk...', 'system', 0, '2026-03-01 19:26:07', NULL, 0, NULL),
(15, 3, 'New patient Registered', 'ruhi (ruhi@gmail.com) has registered.', 'system', 0, '2026-03-01 19:27:18', NULL, 0, NULL),
(16, 3, 'New patient Registered', 'furko (furko@gmail.com) has registered.', 'system', 0, '2026-03-01 21:03:24', NULL, 0, NULL),
(17, 3, 'New patient Registered', 'ritu (ritu@gmail.com) has registered.', 'system', 0, '2026-03-01 22:03:45', NULL, 0, NULL),
(18, 3, 'New Contact Message from fuhad', 'Service: home-care | Message: jhk...', 'system', 0, '2026-03-03 19:48:11', NULL, 0, NULL),
(19, 3, 'New patient Registered', 'fuhad (fuhad@gmail.com) has registered.', 'system', 0, '2026-03-03 19:53:34', NULL, 0, NULL),
(20, 87, 'Payment Successful', 'Your payment of $3000 for appointment #5 has been completed successfully.', 'payment', 0, '2026-03-03 20:43:17', NULL, 0, NULL),
(21, 3, 'New nurse Registered', 'Alice (alice@gmail.com) has registered.', 'system', 0, '2026-03-03 21:00:30', NULL, 0, NULL),
(22, 3, 'New nurse Registered', 'pru (pru@gmail.com) has registered.', 'system', 0, '2026-03-03 21:55:10', NULL, 0, NULL),
(23, 3, 'New nurse Registered', 'loki (loki@gmil.com) has registered.', 'system', 0, '2026-03-04 19:32:23', NULL, 0, NULL),
(24, 3, 'New nurse Registered', 'loki (loki@gmail.com) has registered.', 'system', 0, '2026-03-04 19:33:39', NULL, 0, NULL),
(25, 3, 'New nurse Registered', 'tushi (tushi@gmail.com) has registered.', 'system', 0, '2026-03-05 09:24:38', NULL, 0, NULL),
(26, 3, 'New patient Registered', 'shimu (shimu@gmail.com) has registered.', 'system', 0, '2026-03-05 11:04:22', NULL, 0, NULL),
(27, 94, 'Payment Successful', 'Your payment of $4199.99 for appointment #10 has been completed successfully.', 'payment', 0, '2026-03-05 11:10:30', NULL, 0, NULL),
(28, 93, 'পেমেন্ট সফল', 'আপনার #9 অ্যাপয়েন্টমেন্টের $350.00 পেমেন্ট সম্পন্ন হয়েছে।', 'payment', 0, '2026-03-05 18:54:14', NULL, 0, NULL),
(29, 94, 'Payment Successful', 'Your payment of $3000 for appointment #11 has been completed successfully.', 'payment', 0, '2026-03-05 19:13:31', NULL, 0, NULL),
(30, 94, 'Payment Successful', 'Your payment of $2000 for appointment #12 has been completed successfully.', 'payment', 0, '2026-03-05 19:20:51', NULL, 0, NULL),
(31, 3, 'New patient Registered', 'promi (promi@gmail.com) has registered.', 'system', 0, '2026-03-05 22:05:08', NULL, 0, NULL),
(32, 95, 'Payment Successful', 'Your payment of $2500 for appointment #13 has been completed successfully.', 'payment', 0, '2026-03-05 22:06:26', NULL, 0, NULL),
(33, 93, 'পেমেন্ট সফল', 'আপনার #13 অ্যাপয়েন্টমেন্টের $1750.00 পেমেন্ট সম্পন্ন হয়েছে।', 'payment', 0, '2026-03-05 22:07:55', NULL, 0, NULL),
(34, 3, 'New nurse Registered', 'mili (mili@gmail.com) has registered.', 'system', 0, '2026-03-06 00:28:11', NULL, 0, NULL),
(35, 95, 'Payment Successful', 'Your payment of $5000 for appointment #14 has been completed successfully.', 'payment', 0, '2026-03-06 00:33:50', NULL, 0, NULL),
(36, 95, 'Payment Successful', 'Your payment of $5000 for appointment #15 has been completed successfully.', 'payment', 0, '2026-03-06 00:46:39', NULL, 0, NULL),
(37, 3, 'New Contact Message from ruhi', 'Service: home-care | Message: needed...', 'system', 0, '2026-03-06 00:48:32', NULL, 0, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `nurse_payments`
--

CREATE TABLE `nurse_payments` (
  `id` int(11) NOT NULL,
  `nurse_id` int(11) DEFAULT NULL,
  `nurse_name` varchar(255) DEFAULT NULL,
  `appointment_id` int(11) DEFAULT NULL,
  `service_amount` decimal(10,2) DEFAULT NULL,
  `commission_percentage` decimal(5,2) DEFAULT 70.00,
  `nurse_amount` decimal(10,2) DEFAULT NULL,
  `payment_status` enum('pending','paid') DEFAULT 'pending',
  `payment_date` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `nurse_payments`
--

INSERT INTO `nurse_payments` (`id`, `nurse_id`, `nurse_name`, `appointment_id`, `service_amount`, `commission_percentage`, `nurse_amount`, `payment_status`, `payment_date`, `created_at`) VALUES
(1, 2, NULL, 1, 150.00, 70.00, 105.00, 'paid', '2025-10-14 16:38:03', '2025-10-14 13:27:24'),
(2, 2, NULL, 2, 200.00, 70.00, 140.00, 'paid', '2025-10-14 13:46:23', '2025-10-14 13:27:24'),
(3, 2, NULL, 1, 150.00, 70.00, 105.00, 'pending', NULL, '2025-10-14 15:49:10'),
(4, 2, NULL, 2, 200.00, 70.00, 140.00, 'paid', '2025-10-14 15:55:59', '2025-10-14 15:49:10'),
(5, 2, NULL, 3, 180.00, 70.00, 126.00, 'paid', NULL, '2025-10-14 15:49:10'),
(6, 2, NULL, 4, 220.00, 70.00, 154.00, 'paid', NULL, '2025-10-14 15:49:10'),
(7, 93, NULL, 8, 1000.00, 70.00, 700.00, 'paid', '2026-03-05 10:54:07', '2026-03-05 10:54:07'),
(8, 93, NULL, 9, 500.00, 70.00, 350.00, 'paid', '2026-03-05 18:54:14', '2026-03-05 10:54:07'),
(9, 93, NULL, 11, 3000.00, 70.00, 2100.00, 'paid', NULL, '2026-03-05 20:28:05'),
(10, 93, NULL, 10, 2000.00, 70.00, 1400.00, 'paid', NULL, '2026-03-05 20:28:05'),
(11, 93, NULL, 13, 2500.00, 70.00, 1750.00, 'paid', '2026-03-05 22:07:55', '2026-03-05 22:06:24'),
(12, 97, NULL, 14, 5000.00, 70.00, 3500.00, 'paid', '2026-03-06 00:33:49', '2026-03-06 00:33:49'),
(13, 97, NULL, 15, 5000.00, 70.00, 3500.00, 'paid', '2026-03-06 00:46:37', '2026-03-06 00:46:37');

-- --------------------------------------------------------

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `id` int(11) NOT NULL,
  `patient_id` int(11) DEFAULT NULL,
  `amount` decimal(10,2) DEFAULT NULL,
  `status` varchar(20) DEFAULT NULL,
  `payment_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `payment_method` enum('bkash','nagad','card','bank') DEFAULT 'bkash',
  `payment_type` enum('patient_to_admin','admin_to_nurse') DEFAULT 'patient_to_admin',
  `appointment_id` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `payments`
--

INSERT INTO `payments` (`id`, `patient_id`, `amount`, `status`, `payment_date`, `payment_method`, `payment_type`, `appointment_id`, `created_at`) VALUES
(1, 1, 150.00, 'paid', '2025-08-25 03:00:00', 'bkash', 'patient_to_admin', NULL, '2025-10-11 20:07:54'),
(2, 1, 200.00, 'pending', '2025-08-26 05:00:00', 'bkash', 'patient_to_admin', NULL, '2025-10-11 20:07:54'),
(3, 16, 0.01, '', '2025-10-08 18:03:12', 'bkash', 'patient_to_admin', NULL, '2025-10-11 20:07:54'),
(4, 3, 15000.00, '', '2025-10-13 15:43:11', 'bkash', 'patient_to_admin', NULL, '2025-10-13 15:43:11'),
(5, 3, 1500.00, '', '2025-10-14 17:00:54', 'bkash', 'patient_to_admin', NULL, '2025-10-14 17:00:54'),
(6, 87, 3000.00, '', '2026-03-03 20:43:14', 'bkash', 'patient_to_admin', 5, '2026-03-03 20:43:14'),
(10, 94, 4199.99, 'paid', '2026-03-05 11:10:28', 'bkash', 'patient_to_admin', 10, '2026-03-05 11:10:28'),
(11, 94, 3000.00, 'paid', '2026-03-05 19:13:30', 'bkash', 'patient_to_admin', 11, '2026-03-05 19:13:30'),
(12, 94, 2000.00, '', '2026-03-05 19:20:49', 'nagad', 'patient_to_admin', 12, '2026-03-05 19:20:49'),
(13, 95, 2500.00, 'completed', '2026-03-05 22:06:24', 'nagad', 'patient_to_admin', 13, '2026-03-05 22:06:24'),
(14, 95, 5000.00, 'completed', '2026-03-06 00:33:49', 'bkash', 'patient_to_admin', 14, '2026-03-06 00:33:49'),
(15, 95, 5000.00, 'completed', '2026-03-06 00:46:37', 'bkash', 'patient_to_admin', 15, '2026-03-06 00:46:37');

-- --------------------------------------------------------

--
-- Table structure for table `profiles`
--

CREATE TABLE `profiles` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `avatar` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `profiles`
--

INSERT INTO `profiles` (`id`, `user_id`, `phone`, `address`, `avatar`) VALUES
(1, 42, '', '', NULL),
(2, 45, '', '', NULL),
(3, 68, NULL, NULL, NULL),
(4, 71, NULL, NULL, NULL),
(5, 72, NULL, NULL, NULL),
(6, 74, NULL, NULL, NULL),
(7, 78, NULL, NULL, NULL),
(8, 81, NULL, NULL, NULL),
(9, 82, NULL, NULL, NULL),
(10, 83, NULL, NULL, NULL),
(11, 84, NULL, NULL, NULL),
(12, 86, NULL, NULL, NULL),
(13, 87, NULL, NULL, NULL),
(14, 88, NULL, NULL, NULL),
(15, 90, NULL, NULL, NULL),
(16, 91, NULL, NULL, NULL),
(17, 92, NULL, NULL, NULL),
(18, 93, NULL, NULL, NULL),
(19, 94, NULL, NULL, NULL),
(20, 95, NULL, NULL, NULL),
(21, 97, NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','nurse','patient') DEFAULT 'patient',
  `status` enum('active','inactive') DEFAULT 'active',
  `created_by_admin` tinyint(1) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `status`, `created_by_admin`) VALUES
(1, 'John Doe', 'patient@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'patient', 'active', 0),
(2, 'Jane Smith', 'nurse@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'nurse', 'active', 1),
(3, 'Dr. Brown', 'admin@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 'active', 1),
(4, 'firo', 'firo@mail.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'patient', 'active', 0),
(5, 'Alice Patient', 'alice@example.com', '123456', 'patient', 'active', 0),
(6, 'ripa', 'ripa@gmail.com', '1234', 'nurse', 'active', 1),
(8, 'Ripa', 'ripa@example.com', '1234', 'nurse', 'active', 1),
(9, 'Lisa', 'lisa@example.com', '11', 'nurse', 'active', 1),
(12, 'Nipa Akhter', 'nipa@gmail.com', '112', 'patient', 'active', 0),
(13, 'Akhter', 'akhter@gmail.com', '22', 'nurse', 'active', 1),
(14, 'TItu', 'titu@example.com', '11', 'patient', 'active', 0),
(15, 'Shithi', 'shithi@example.com', '22', 'nurse', 'active', 1),
(16, 'Dalia', 'dalia@example.com', '44', 'patient', 'active', 0),
(17, 'Lina', 'lina@example.com', '55', 'nurse', 'active', 1),
(18, 'Admin User', 'admin@carelink.com', '$2b$10$EpjX0BbS27LY8p9S5W7u6u958Lp.pY06K5S1.Yf78H556755432', 'admin', 'active', 1),
(20, 'Super Admin', 'superadmin@carelink.com', 'admin123', 'admin', 'active', 1),
(24, 'kiti', 'kiti@gamail.com', '13', 'patient', 'active', 0),
(25, 'Aani', 'aani2gmail.com', '01', 'patient', 'active', 0),
(26, 'Aani', 'aani@gmail.com', '01', 'patient', 'active', 0),
(27, 'Faria tithi', 'faria@gmail.com', '89', 'patient', 'active', 0),
(28, 'Jane Smith', 'ss@gmail.com', '123456', 'nurse', 'active', 1),
(29, 'Sadia Rakhi', 'sadiarakhibu202211062130@gmail.com', 'Qrpt217M!', 'patient', 'active', 0),
(30, 'Sadia Afrose', 'sadiaafroserakhi@gmail.com', 'Qrpt217M!', 'nurse', 'active', 1),
(31, 'Sifat', 'rashedsifat20059@gmail.com', 'sifat2200592', 'patient', 'active', 0),
(32, 'titli', 'titli@gmail.com', '123456', 'patient', 'active', 0),
(33, 'luba', 'luba@gmail.com', '220', 'patient', 'active', 0),
(34, 'lubna', 'lubna@gmail.com', '3344', 'patient', 'active', 0),
(36, 'Raha', 'raha@gmail.com', '77', 'patient', 'active', 0),
(38, 'Raha', 'raha123@gmail.com', '77', 'patient', 'active', 0),
(39, 'tuha', 'tuha@gmail.com', '01', 'patient', 'active', 0),
(40, 'Demo Nurse', 'nurse@carelink.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'nurse', 'active', 1),
(41, 'Demo Patient', 'patient@carelink.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'patient', 'active', 0),
(42, 'wahida', 'wahida@gmail.com', '$2b$10$oQqIcEwDBTag1nXcPSBWze/ZR9HkgK2zkylpD2W6R0BwiKg37AJH2', 'patient', 'active', 0),
(45, 'rifat', 'rifat@gmail.com', '$2b$10$SjKAm9pDqEQkB1c8rsux5uHA7R4GpzkuklZn7CU2j13GRTA6nmKbi', 'patient', 'active', 0),
(68, 'Taiba', 'taiba@gmail.com', '$2b$10$OksSW6dHGkSI/zZiWYCSwupAm0A8u.qwQwwlY6usE95Lr6LvOF/J.', 'patient', 'active', 0),
(71, 'Priti', 'priti@gmail.com', '$2b$10$N4pAYwG/Go1ngQdXOJoSAu9pg702qJnLKa1FhbsSSYyRVjJ2jQOtu', 'patient', 'active', 0),
(72, 'Kriti', 'kriti@gmail.com', '$2b$10$fFaSsRhISILUzyTaMW7ilOPT8KE5Lf3Gx4ZF0iYEvjO9hcrmcvxgC', 'patient', 'active', 0),
(74, 'Rifa', 'rifa@gmail.com', '$2b$10$mUcgUuDRxct1w0sICPd0PeRsH4tjLrhueDy.SILnLE7zGNmtpPnJq', 'nurse', 'active', 0),
(78, 'Admin', 'test@test.com', '$2b$10$9aK682ntJUrYLqxHsI9SfeKg0bT5WYtT84kzKMFgCiPwFBGDsqSBu', 'admin', 'active', 0),
(81, 'puki', 'puki@gmail.com', '$2b$10$DnrTW2wb.dEjGI.mDkhcR.zM5bWVzqSM0eBvoUnTb7OP1J9/A0DAC', 'patient', 'active', 0),
(82, 'nurse12', 'nu@gmail.com', '$2b$10$Z4UUHwYpXB3RzyrdxZRc7uImkinwVJIrM0ASmhm91eqIxbmiQOnL.', 'nurse', 'active', 0),
(83, 'ruhi', 'ruhi@gmail.com', '$2b$10$GEbal7dtetuJZujdDhRzS.VL0lxZdC87J7Y3tvYG8JBGRow8Vwrca', 'patient', 'active', 0),
(84, 'furko', 'furko@gmail.com', '$2b$10$SDwHoE2Rx3xcWtnT8OpOcu852F/g50WhqHPhQkeENkxj3LwG5g22i', 'patient', 'active', 0),
(86, 'ritu', 'ritu@gmail.com', '$2b$10$AKlimAYxQ8xeAJXhYEL7AucHAjbqcJx/OySIuLMOlHJgt4kZ6GuzS', 'patient', 'active', 0),
(87, 'fuhad', 'fuhad@gmail.com', '$2b$10$5/ACB6p4QmG3zm/hbFXJR.Yi1AFAIaUINe4yUwfZry0FSmh4iX5XC', 'patient', 'active', 0),
(88, 'Alice', 'alice@gmail.com', '$2b$10$odMDLQW14uBURm/2vTuMuOFHNnhf33sq8PqFccCb0litkW/jZDale', 'nurse', 'active', 0),
(90, 'pru', 'pru@gmail.com', '$2b$10$Lt1LIfOUI7p4r6mbZhMRMu5AILzC2jdCp6lQRKY424PttL5YiVbCa', 'nurse', 'active', 0),
(91, 'loki', 'loki@gmil.com', '$2b$10$jKLkfjLMBWyd5svILr7mFuUMwJky6wGlcHxwGIgeafwr0NCHBv7PO', 'nurse', 'active', 0),
(92, 'loki', 'loki@gmail.com', '$2b$10$ekim0i22Vm7WhxkktJxfC.ER42MT0LGAR0wRvn5JAieuRPW2KE7ZW', 'nurse', 'active', 0),
(93, 'tushi', 'tushi@gmail.com', '$2b$10$b4vtHbPR0MpN8jSncg0HoOiQtrMg6LZhEPXYv3kq29OIeDrhl4GJi', 'nurse', 'active', 0),
(94, 'shimu', 'shimu@gmail.com', '$2b$10$GsZGEvM35Ywk.cq0rHgJr.6d0A9HG0pS2EY09Gaiohc5ZqpIlahDu', 'patient', 'active', 0),
(95, 'promi', 'promi@gmail.com', '$2b$10$yGGZaQd0gDwEDwIoh2fuCe9tKSa8uQZRgWahRr76j2frHUmuOwakm', 'patient', 'active', 0),
(97, 'mili', 'mili@gmail.com', '$2b$10$tfqmhjPFrY.cD5gvblv9tOCsPbuoun5V1IKg/e0lVjy.H5SJ.RMUi', 'nurse', 'active', 0);

--
-- Indexes for dumped tables
--
-- nurses table
CREATE TABLE IF NOT EXISTS nurses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    service_type VARCHAR(100),
    amount VARCHAR(50),
    status VARCHAR(20) DEFAULT 'Active'
);
CREATE TABLE IF NOT EXISTS refunds (
    id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT,
    appointment_id INT,
    payment_id INT,
    amount DECIMAL(10,2),
    reason TEXT,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE
);

-- Demo nurse data inserting
INSERT INTO nurses (name, phone, service_type, amount, status) VALUES 
('Mst. Rahima', '01712-XXXXXX', 'Premium Care (Weekly)', '25000 tk', 'Active'),
('Sultana Akter', '01823-XXXXXX', 'Complete Care (Monthly)', '40000 tk', 'Active');
--

INSERT INTO refunds (patient_name, amount, reason, status) VALUES ('Test Patient', 500, 'Wrong service', 'pending');
-- Indexes for table `appointments`
--
-- To save the site's global setting
CREATE TABLE IF NOT EXISTS site_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- To save admin notification preferences
CREATE TABLE IF NOT EXISTS admin_notification_prefs (
    admin_id INT PRIMARY KEY,
    email_notifications BOOLEAN DEFAULT TRUE,
    notify_on_booking BOOLEAN DEFAULT TRUE,
    notify_on_refund BOOLEAN DEFAULT TRUE,
    notify_on_contact BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Add some default site settings (as needed)
INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES
('site_name', 'CareLink'),
('site_logo', '/img/logo.png'),
('contact_phone', '+880 1234-567890'),
('contact_email', 'info@carelink.com'),
('contact_address', 'Dhaka, Bangladesh');
ALTER TABLE `appointments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `patient_id` (`patient_id`),
  ADD KEY `nurse_id` (`nurse_id`);

--
ALTER TABLE appointments 
ADD COLUMN patient_phone VARCHAR(20), 
ADD COLUMN service_name VARCHAR(100);

ALTER TABLE appointments ADD COLUMN service_needed VARCHAR(100) DEFAULT NULL;

-- Indexes for table `blogs`
--
ALTER TABLE appointments ADD COLUMN nurse_name VARCHAR(255) AFTER patient_name;

ALTER TABLE `blogs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `author_id` (`author_id`);

--
-- Indexes for table `contact_messages`
--
ALTER TABLE `contact_messages`
  ADD PRIMARY KEY (`id`);

--
ALTER TABLE contact_messages ADD COLUMN selected_nurse VARCHAR(255);

-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `nurse_payments`
--
ALTER TABLE `nurse_payments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `nurse_id` (`nurse_id`),
  ADD KEY `appointment_id` (`appointment_id`);

--
-- Indexes for table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `patient_id` (`patient_id`),
  ADD KEY `appointment_id` (`appointment_id`);

--
-- Indexes for table `profiles`
--
ALTER TABLE `profiles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

  ALTER TABLE refunds ADD COLUMN patient_name VARCHAR(255) AFTER id;
UPDATE refunds SET patient_name = CONCAT('User_', patient_id) WHERE patient_name IS NULL;

--

ALTER TABLE refunds 
ADD COLUMN nurse_id INT AFTER appointment_id,
ADD COLUMN contact_phone VARCHAR(20) AFTER reason;

ALTER TABLE refunds 
ADD FOREIGN KEY (nurse_id) REFERENCES users(id);
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `appointments`
--
ALTER TABLE `appointments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `blogs`
--
ALTER TABLE `blogs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `contact_messages`
--
ALTER TABLE `contact_messages`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `notifications`
--
ALTER TABLE `notifications`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=38;

--
-- AUTO_INCREMENT for table `nurse_payments`
--
ALTER TABLE `nurse_payments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `payments`
--
ALTER TABLE `payments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `profiles`
--
ALTER TABLE `profiles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=98;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `appointments`
--
ALTER TABLE `appointments`
  ADD CONSTRAINT `appointments_ibfk_1` FOREIGN KEY (`patient_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `appointments_ibfk_2` FOREIGN KEY (`nurse_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `blogs`
--
ALTER TABLE `blogs`
  ADD CONSTRAINT `blogs_ibfk_1` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `nurse_payments`
--
ALTER TABLE `nurse_payments`
  ADD CONSTRAINT `nurse_payments_ibfk_1` FOREIGN KEY (`nurse_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `nurse_payments_ibfk_2` FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `payments_ibfk_1` FOREIGN KEY (`patient_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `payments_ibfk_2` FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`id`) ON DELETE SET NULL;

--
ALTER TABLE refunds
ADD patient_phone VARCHAR(20),
ADD nurse_name VARCHAR(255),
ADD nurse_phone VARCHAR(20),
ADD service VARCHAR(100);

UPDATE refunds r
JOIN profiles p ON r.patient_phone = p.phone
JOIN users u ON p.user_id = u.id
SET r.patient_id = u.id
WHERE r.patient_id IS NULL;

-- Constraints for table `profiles`
--
ALTER TABLE `profiles`
  ADD CONSTRAINT `profiles_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;
ALTER TABLE `users` ADD COLUMN `is_online` TINYINT(1) NOT NULL DEFAULT 0;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
