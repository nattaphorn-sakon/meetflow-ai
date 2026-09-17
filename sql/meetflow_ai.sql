-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3007
-- Generation Time: Sep 06, 2026 at 12:26 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `meetflow_ai`
--

-- --------------------------------------------------------

--
-- Table structure for table `ai_action_items`
--

CREATE TABLE `ai_action_items` (
  `action_item_id` int(11) NOT NULL,
  `meeting_id` int(11) NOT NULL,
  `title` varchar(200) NOT NULL,
  `description` text DEFAULT NULL,
  `suggested_assignee` int(11) DEFAULT NULL,
  `suggested_due_date` date DEFAULT NULL,
  `is_converted_to_task` tinyint(1) DEFAULT 0,
  `task_id` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `attachments`
--

CREATE TABLE `attachments` (
  `attachment_id` int(11) NOT NULL,
  `project_id` int(11) DEFAULT NULL,
  `meeting_id` int(11) DEFAULT NULL,
  `task_id` int(11) DEFAULT NULL,
  `uploaded_by` int(11) NOT NULL,
  `file_name` varchar(255) NOT NULL,
  `file_url` varchar(500) NOT NULL,
  `file_type` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `direct_messages`
--

CREATE TABLE `direct_messages` (
  `id` int(11) NOT NULL,
  `sender_user_id` int(11) NOT NULL,
  `recipient_user_id` int(11) NOT NULL,
  `message` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `read_at` timestamp NULL DEFAULT NULL,
  `attachment_url` varchar(500) DEFAULT NULL,
  `attachment_name` varchar(255) DEFAULT NULL,
  `attachment_type` varchar(150) DEFAULT NULL,
  `attachment_size` bigint(20) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `direct_messages`
--

INSERT INTO `direct_messages` (`id`, `sender_user_id`, `recipient_user_id`, `message`, `created_at`, `read_at`, `attachment_url`, `attachment_name`, `attachment_type`, `attachment_size`) VALUES
(1, 3, 1, 'เป็นไงบ้างง', '2026-09-05 16:18:29', '2026-09-05 16:18:29', NULL, NULL, NULL, NULL),
(2, 1, 3, 'ยืมเงินหน่อยย', '2026-09-05 16:29:05', '2026-09-05 16:29:20', NULL, NULL, NULL, NULL),
(3, 1, 3, 'มีไหม300', '2026-09-05 16:29:13', '2026-09-05 16:29:20', NULL, NULL, NULL, NULL),
(4, 3, 1, 'ไม่มีจ้าา', '2026-09-05 16:31:45', '2026-09-05 16:31:46', NULL, NULL, NULL, NULL),
(5, 3, 1, 'มีแต่หมอยกับรอยยิ้ม', '2026-09-05 16:31:57', '2026-09-05 16:31:58', NULL, NULL, NULL, NULL),
(6, 3, 1, '', '2026-09-05 16:53:58', '2026-09-05 16:54:23', '/uploads/direct-messages/0507ed8b-1f54-45bc-ad70-3dce07990534.png', '2.png', 'image/png', 3365065),
(7, 1, 3, '55555555', '2026-09-05 16:58:38', '2026-09-05 16:58:38', NULL, NULL, NULL, NULL),
(8, 3, 1, '555', '2026-09-05 16:58:47', '2026-09-05 16:58:47', NULL, NULL, NULL, NULL),
(9, 1, 3, '555555555', '2026-09-05 16:58:57', '2026-09-05 16:58:57', NULL, NULL, NULL, NULL),
(10, 3, 1, '555', '2026-09-05 17:02:48', '2026-09-05 17:02:48', NULL, NULL, NULL, NULL),
(11, 1, 3, 'เมมม', '2026-09-05 17:14:17', '2026-09-05 17:15:05', NULL, NULL, NULL, NULL),
(12, 1, 3, '555', '2026-09-05 17:53:18', NULL, NULL, NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `meetings`
--

CREATE TABLE `meetings` (
  `meeting_id` int(11) NOT NULL,
  `project_id` int(11) DEFAULT NULL,
  `title` varchar(200) NOT NULL,
  `description` text DEFAULT NULL,
  `meeting_date` date DEFAULT NULL,
  `start_time` time DEFAULT NULL,
  `end_time` time DEFAULT NULL,
  `meeting_link` varchar(255) DEFAULT NULL,
  `status` varchar(32) NOT NULL DEFAULT 'scheduled',
  `ai_enabled` tinyint(1) DEFAULT 0,
  `created_by` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `notes` longtext DEFAULT NULL,
  `live_started_at` datetime DEFAULT NULL,
  `live_ended_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `meetings`
--

INSERT INTO `meetings` (`meeting_id`, `project_id`, `title`, `description`, `meeting_date`, `start_time`, `end_time`, `meeting_link`, `status`, `ai_enabled`, `created_by`, `created_at`, `updated_at`, `notes`, `live_started_at`, `live_ended_at`) VALUES
(1, 1, 'day one', 'sgbhnjmk,', '2026-09-03', '22:53:00', '23:23:00', NULL, 'ended', 1, 3, '2026-09-03 15:54:03', '2026-09-05 14:43:49', NULL, '2026-09-05 21:43:46', '2026-09-05 21:43:49'),
(2, 1, 'หกดเ้่', 'หกดเ', '2026-09-04', '10:01:00', '10:16:00', NULL, 'in_progress', 1, 3, '2026-09-04 03:01:56', '2026-09-05 18:46:30', NULL, '2026-09-06 01:46:30', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `meeting_action_items`
--

CREATE TABLE `meeting_action_items` (
  `id` int(11) NOT NULL,
  `meeting_id` int(11) NOT NULL,
  `title` varchar(500) NOT NULL,
  `description` text DEFAULT NULL,
  `suggested_assignee_name` varchar(255) DEFAULT NULL,
  `suggested_assignee_user_id` int(11) DEFAULT NULL,
  `suggested_due_date` date DEFAULT NULL,
  `converted_task_id` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT NULL,
  `session_date` date DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `meeting_action_items`
--

INSERT INTO `meeting_action_items` (`id`, `meeting_id`, `title`, `description`, `suggested_assignee_name`, `suggested_assignee_user_id`, `suggested_due_date`, `converted_task_id`, `created_at`, `updated_at`, `session_date`) VALUES
(9, 1, 'พัฒนาหน้า Dashboard และ REST API เชื่อมต่อฐานข้อมูล', 'ทำหน้า Dashboard และพัฒนา REST API เชื่อมต่อฐานข้อมูลให้เรียบร้อย', NULL, NULL, '2027-01-20', NULL, '2026-09-05 14:42:48', NULL, '2026-09-05'),
(11, 2, 'พัฒนา Backend และ REST API สำหรับ Dashboard', 'เริ่มต้นพัฒนาส่วนของ Backend และ REST API สำหรับ Dashboard และส่งมอบงานภายในวันที่ 15 กันยายน 2026', NULL, NULL, '2026-09-15', 6, '2026-09-05 14:47:31', '2026-09-05 14:48:14', '2026-09-05'),
(12, 2, 'จัดทำ Report ให้เสร็จ', 'ทำ Report ให้เสร็จ', NULL, NULL, '2026-09-05', NULL, '2026-09-05 14:56:18', NULL, '2026-09-04'),
(13, 2, 'ทดสอบระบบ Meeting อีกครั้ง', 'ทดสอบ Meeting อีกครั้ง', NULL, NULL, NULL, NULL, '2026-09-05 14:56:18', NULL, '2026-09-04'),
(14, 2, 'สรุปผลการทดสอบ Meeting', 'สรุปผลการทดสอบ Meeting ให้เสร็จ', NULL, NULL, '2026-09-05', NULL, '2026-09-05 14:56:18', NULL, '2026-09-04');

-- --------------------------------------------------------

--
-- Table structure for table `meeting_call_invitations`
--

CREATE TABLE `meeting_call_invitations` (
  `meeting_call_id` int(11) NOT NULL,
  `meeting_id` int(11) NOT NULL,
  `caller_user_id` int(11) NOT NULL,
  `callee_user_id` int(11) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'ringing',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `responded_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `meeting_call_invitations`
--

INSERT INTO `meeting_call_invitations` (`meeting_call_id`, `meeting_id`, `caller_user_id`, `callee_user_id`, `status`, `created_at`, `responded_at`, `expires_at`) VALUES
(1, 2, 3, 1, 'missed', '2026-09-05 18:34:00', '2026-09-05 18:34:45', '2026-09-05 18:34:45');

-- --------------------------------------------------------

--
-- Table structure for table `meeting_messages`
--

CREATE TABLE `meeting_messages` (
  `id` int(11) NOT NULL,
  `meeting_id` int(11) NOT NULL,
  `sender_user_id` int(11) NOT NULL,
  `message` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `meeting_messages`
--

INSERT INTO `meeting_messages` (`id`, `meeting_id`, `sender_user_id`, `message`, `created_at`, `updated_at`) VALUES
(1, 2, 3, 'พร้อมยัง', '2026-09-04 14:26:05', NULL),
(2, 2, 1, 'จ้าแม่', '2026-09-04 14:26:24', NULL),
(3, 2, 1, 'ทำไรกินน้อ', '2026-09-04 14:26:28', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `meeting_participants`
--

CREATE TABLE `meeting_participants` (
  `meeting_participant_id` int(11) NOT NULL,
  `meeting_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `attendance_status` enum('invited','accepted','declined','attended','absent') DEFAULT 'invited',
  `joined_at` datetime DEFAULT NULL,
  `left_at` datetime DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 0,
  `last_seen_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `meeting_participants`
--

INSERT INTO `meeting_participants` (`meeting_participant_id`, `meeting_id`, `user_id`, `attendance_status`, `joined_at`, `left_at`, `is_active`, `last_seen_at`) VALUES
(1, 1, 3, 'invited', '2026-09-05 21:43:46', NULL, 0, NULL),
(2, 1, 1, 'invited', '2026-09-04 00:22:20', NULL, 0, NULL),
(3, 2, 3, 'invited', '2026-09-06 01:53:45', NULL, 0, NULL),
(4, 2, 1, 'invited', '2026-09-06 01:53:46', NULL, 1, '2026-09-06 02:04:10');

-- --------------------------------------------------------

--
-- Table structure for table `meeting_summaries`
--

CREATE TABLE `meeting_summaries` (
  `summary_id` int(11) NOT NULL,
  `meeting_id` int(11) NOT NULL,
  `transcript` longtext DEFAULT NULL,
  `summary` longtext DEFAULT NULL,
  `key_points` longtext DEFAULT NULL,
  `generated_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `decisions` longtext DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `summary_text` longtext DEFAULT NULL,
  `session_date` date DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `meeting_summaries`
--

INSERT INTO `meeting_summaries` (`summary_id`, `meeting_id`, `transcript`, `summary`, `key_points`, `generated_at`, `decisions`, `updated_at`, `summary_text`, `session_date`, `created_at`) VALUES
(1, 1, 'ณัฏฐพร สาคร: ฮัลโหล\nณัฏฐพร สาคร: สวัสดีค่ะ\nณัฏฐพร สาคร: วันนี้เราจะทำงานกัน\nณัฏฐพร สาคร: ok\nพลอน ยินดีรัมย์: กวาดพี่ ณัฐพร\nพลอน ยินดีรัมย์: วันนี้เราพร้อมแล้ว\nพลอน ยินดีรัมย์: โอเค วันนี้เราพร้อมแล้วกอไก่ ขอข้าวขวดขวดขวด\nณัฏฐพร สาคร: ฮัลโหล\nณัฏฐพร สาคร: OK\nณัฏฐพร สาคร: วันนี้\nณัฏฐพร สาคร: จะ\nณัฏฐพร สาคร: วันนี้จะพาทำ\nณัฏฐพร สาคร: อาบน้ำ\nณัฏฐพร สาคร: กินข้าว\nณัฏฐพร สาคร: สวัสดีวันเจ้าของทุกคนไปที่คัดสรรเชื้อวาสรรค์นี้เราจะไปวัดแล้วก็จะไปซื้อข้าวกินที่ตลาดแล้วก็จะไปเที่ยวที่เทอร์มินอลแล้วก็จะไปเรียนที่มทสแล้วก็จะไปตลาดประตู 4 แล้วก็จะไปประตู 1\nพลอน ยินดีรัมย์: ณัฐพร ไปทำงานตรงนั้นนะ แบคอิน\nพลอน ยินดีรัมย์: ทำให้มันเรียบร้อยทำให้มันเรียบร้อยนะ พรุ่งนี้เราต้องส่งแล้วก็พรีเซนต์กับอาจารย์ธาราเราต้องเริศ\nพลอน ยินดีรัมย์: กอไก่ขไข่นี้แล้วคอกวัวของเราอ้ายจำได้มั้ย', 'ทีมพูดคุยในที่ประชุม โดยมี ณัฏฐพร สาคร และ พลอน ยินดีรัมย์ ร่วมสนทนา จากบทถอดเสียงจริงของ meeting นี้', '[\"ณัฏฐพร สาคร พูดว่า ฮัลโหล สวัสดีค่ะ วันนี้เราจะทำงานกัน ok\",\"พลอน ยินดีรัมย์ พูดว่า กวาดพี่ ณัฐพร วันนี้เราพร้อมแล้ว โอเค วันนี้เราพร้อมแล้วกอไก่ ขอข้าวขวดขวดขวด\",\"ณัฏฐพร สาคร พูดว่า ฮัลโหล OK วันนี้ จะ วันนี้จะพาทำ อาบน้ำ กินข้าว สวัสดีวันเจ้าของทุกคนไปที่คัดสรรเชื้อวาสรรค์นี้เราจะไปวัดแล้วก็จะไปซื้อข้าวกินที่ตลาดแล้วก็จะไปเที่ยวที่เทอร์มินอลแล้วก็จะไปเรียนที่มทสแล้วก็จะไปตลาดประตู 4 แล้วก็จะไปประตู 1\",\"พลอน ยินดีรัมย์ พูดว่า ณัฐพร ไปทำงานตรงนั้นนะ แบคอิน ทำให้มันเรียบร้อยทำให้มันเรียบร้อยนะ พรุ่งนี้เราต้องส่งแล้วก็พรีเซนต์กับอาจารย์ธาราเราต้องเริศ กอไก่ขไข่นี้แล้วคอกวัวของเราอ้ายจำได้มั้ย\"]', '2026-09-03 17:37:29', '[\"ฮัลโหล สวัสดีค่ะ วันนี้เราจะทำงานกัน ok\",\"ฮัลโหล OK วันนี้ จะ วันนี้จะพาทำ อาบน้ำ กินข้าว สวัสดีวันเจ้าของทุกคนไปที่คัดสรรเชื้อวาสรรค์นี้เราจะไปวัดแล้วก็จะไปซื้อข้าวกินที่ตลาดแล้วก็จะไปเที่ยวที่เทอร์มินอลแล้วก็จะไปเรียนที่มทสแล้วก็จะไปตลาดประตู 4 แล้วก็จะไปประตู 1\",\"ณัฐพร ไปทำงานตรงนั้นนะ แบคอิน ทำให้มันเรียบร้อยทำให้มันเรียบร้อยนะ พรุ่งนี้เราต้องส่งแล้วก็พรีเซนต์กับอาจารย์ธาราเราต้องเริศ กอไก่ขไข่นี้แล้วคอกวัวของเราอ้ายจำได้มั้ย\"]', '2026-09-03 17:37:29', NULL, '2026-09-04', '2026-09-05 14:17:49'),
(2, 2, 'ณัฏฐพร สาคร: วันนี้เราจะทำงาน ก็จะขึ้น transcript อยู่ทางขวามือค่ะอาจารย์\nพลอน ยินดีรัมย์: ค่ะ หนูก็จะพูดแล้ว สวัสดีค่ะหนูมาแล้วค่ะ ในไต้หวัน\nณัฏฐพร สาคร: พรุ่งนี้พรทำ Report ให้เสร็จ กลอน กลอนไม่ใช่กลอน กลอน ทดสอบมิตติ้งอีกครั้ง พรุ่งนี้ต้องสรุปให้เสร็จนะ', 'การประชุมสั้นเพื่อทดสอบการใช้งานระบบ Transcript และติดตามการดำเนินงาน\n\nประเด็นสำคัญ:\n- ระบบรองรับการแสดงผล Transcript ทางด้านขวามือระหว่างการประชุม\n\nขั้นตอนถัดไป:\n- คุณพร ทำ Report ให้แล้วเสร็จภายในวันพรุ่งนี้\n- ทดสอบการประชุมใหม่อีกครั้งในวันพรุ่งนี้', NULL, '2026-09-05 14:56:00', NULL, '2026-09-05 14:56:00', 'การประชุมสั้นเพื่อทดสอบการใช้งานระบบ Transcript และติดตามการดำเนินงาน\n\nประเด็นสำคัญ:\n- ระบบรองรับการแสดงผล Transcript ทางด้านขวามือระหว่างการประชุม\n\nขั้นตอนถัดไป:\n- คุณพร ทำ Report ให้แล้วเสร็จภายในวันพรุ่งนี้\n- ทดสอบการประชุมใหม่อีกครั้งในวันพรุ่งนี้', '2026-09-04', '2026-09-05 14:17:49'),
(5, 1, 'พลอน ยินดีรัมย์: ไปทำงา น นะ งานที่ได้รับมอบหมายอะ เอ่อ ไปทำหน้า dashport แล้วก็ไปทำพวก rest api เชื่อมต่อฐานข้อมูลให้เรียบร้อยส่งวันที่ 20 มกรา 2570 โอเคนะ', 'พลอน ยินดีรัมย์ มอบหมายงานการพัฒนาหน้า Dashboard และการทำ REST API เพื่อเชื่อมต่อกับฐานข้อมูล โดยมีกำหนดส่งมอบงานภายในวันที่ 20 มกราคม 2570 หัวข้อสำคัญ: - มอบหมายการพัฒนาหน้า Dashboard และการจัดทำ REST API สำหรับเชื่อมต่อฐานข้อมูล สิ่งที่ต้องทำต่อไป: - ดำเนินการพัฒนาหน้า Dashboard และ REST API เชื่อมต่อฐานข้อมูลให้เรียบร้อย (กำหนดส่ง: 20 มกราคม 2570)', NULL, '2026-09-05 14:42:40', NULL, '2026-09-05 14:42:40', 'พลอน ยินดีรัมย์ มอบหมายงานการพัฒนาหน้า Dashboard และการทำ REST API เพื่อเชื่อมต่อกับฐานข้อมูล โดยมีกำหนดส่งมอบงานภายในวันที่ 20 มกราคม 2570 หัวข้อสำคัญ: - มอบหมายการพัฒนาหน้า Dashboard และการจัดทำ REST API สำหรับเชื่อมต่อฐานข้อมูล สิ่งที่ต้องทำต่อไป: - ดำเนินการพัฒนาหน้า Dashboard และ REST API เชื่อมต่อฐานข้อมูลให้เรียบร้อย (กำหนดส่ง: 20 มกราคม 2570)', '2026-09-05', '2026-09-05 14:42:08'),
(6, 2, 'ณัฏฐพร สาคร: ทำพรุ่งนี้ทำงานได้ไหม พร คุณพรยินดีรำทำงานนะ จ๊ะพรุ่งนี้ คิดว่า API จะเสร็จวันไหนเราก็แบกเอ็นฟอนต์เป็นยังไงบ้างตอนนี้ถึงไหนแล้วทำส่วนของแดชบอร์ดได้ไหมส่งวันที่ 15 เนาะโอเคของเดือนนี้จ้าโอเคนะ\nพลอน ยินดีรัมย์: โอเคค่ะ เดี๋ยวจะเริ่มทำแบล็คเอ็นนะคะ แล้วก็เรดเอพีไอของแดชบอร์ดให้ค่ะ จะส่งภายในวันที่ 15', 'การประชุมหารือเกี่ยวกับความก้าวหน้าและกำหนดเวลาส่งมอบงานพัฒนาส่วน Dashboard โดยคุณณัฏฐพร สาคร ได้สอบถามถึงการเริ่มงานและกำหนดเวลาแล้วเสร็จของ API รวมถึงความก้าวหน้าของงาน Backend และ Frontend ประเด็นสำคัญ: - มีการกำหนดเป้าหมายการส่งมอบงานในส่วนของ Dashboard ให้เสร็จสิ้นภายในวันที่ 15 ของเดือนนี้ ขั้นตอนถัดไป: - คุณพลอน ยินดีรัมย์ รับผิดชอบเริ่มพัฒนา Backend และ REST API สำหรับ Dashboard โดยมีกำหนดส่งมอบงานภายในวันที่ 15 ของเดือนนี้', NULL, '2026-09-05 14:47:16', NULL, '2026-09-05 14:47:16', 'การประชุมหารือเกี่ยวกับความก้าวหน้าและกำหนดเวลาส่งมอบงานพัฒนาส่วน Dashboard โดยคุณณัฏฐพร สาคร ได้สอบถามถึงการเริ่มงานและกำหนดเวลาแล้วเสร็จของ API รวมถึงความก้าวหน้าของงาน Backend และ Frontend ประเด็นสำคัญ: - มีการกำหนดเป้าหมายการส่งมอบงานในส่วนของ Dashboard ให้เสร็จสิ้นภายในวันที่ 15 ของเดือนนี้ ขั้นตอนถัดไป: - คุณพลอน ยินดีรัมย์ รับผิดชอบเริ่มพัฒนา Backend และ REST API สำหรับ Dashboard โดยมีกำหนดส่งมอบงานภายในวันที่ 15 ของเดือนนี้', '2026-09-05', '2026-09-05 14:44:36');

-- --------------------------------------------------------

--
-- Table structure for table `meeting_transcripts`
--

CREATE TABLE `meeting_transcripts` (
  `id` int(11) NOT NULL,
  `meeting_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `speaker_name` varchar(255) NOT NULL,
  `text` text NOT NULL,
  `started_at` timestamp NULL DEFAULT NULL,
  `ended_at` timestamp NULL DEFAULT NULL,
  `is_final` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `meeting_transcripts`
--

INSERT INTO `meeting_transcripts` (`id`, `meeting_id`, `user_id`, `speaker_name`, `text`, `started_at`, `ended_at`, `is_final`, `created_at`) VALUES
(1, 1, 1, 'ณัฏฐพร สาคร', 'ฮัลโหล', '2026-09-03 17:00:54', '2026-09-03 17:00:56', 1, '2026-09-03 17:00:56'),
(2, 1, 1, 'ณัฏฐพร สาคร', 'สวัสดีค่ะ', '2026-09-03 17:00:57', '2026-09-03 17:00:59', 1, '2026-09-03 17:00:59'),
(3, 1, 1, 'ณัฏฐพร สาคร', 'วันนี้เราจะทำงานกัน', '2026-09-03 17:00:59', '2026-09-03 17:01:04', 1, '2026-09-03 17:01:04'),
(4, 1, 1, 'ณัฏฐพร สาคร', 'ok', '2026-09-03 17:01:06', '2026-09-03 17:01:07', 1, '2026-09-03 17:01:07'),
(5, 1, 3, 'พลอน ยินดีรัมย์', 'กวาดพี่ ณัฐพร', '2026-09-03 17:01:17', '2026-09-03 17:01:18', 1, '2026-09-03 17:01:18'),
(6, 1, 3, 'พลอน ยินดีรัมย์', 'วันนี้เราพร้อมแล้ว', '2026-09-03 17:01:22', '2026-09-03 17:01:24', 1, '2026-09-03 17:01:24'),
(7, 1, 3, 'พลอน ยินดีรัมย์', 'โอเค วันนี้เราพร้อมแล้วกอไก่ ขอข้าวขวดขวดขวด', '2026-09-03 17:01:28', '2026-09-03 17:01:33', 1, '2026-09-03 17:01:33'),
(8, 1, 1, 'ณัฏฐพร สาคร', 'ฮัลโหล', '2026-09-03 17:04:12', '2026-09-03 17:04:28', 1, '2026-09-03 17:04:29'),
(9, 1, 1, 'ณัฏฐพร สาคร', 'OK', '2026-09-03 17:04:30', '2026-09-03 17:04:30', 1, '2026-09-03 17:04:31'),
(10, 1, 1, 'ณัฏฐพร สาคร', 'วันนี้', '2026-09-03 17:04:34', '2026-09-03 17:04:35', 1, '2026-09-03 17:04:35'),
(11, 1, 1, 'ณัฏฐพร สาคร', 'จะ', '2026-09-03 17:04:35', '2026-09-03 17:04:36', 1, '2026-09-03 17:04:36'),
(12, 1, 1, 'ณัฏฐพร สาคร', 'วันนี้จะพาทำ', '2026-09-03 17:07:51', '2026-09-03 17:07:54', 1, '2026-09-03 17:07:54'),
(13, 1, 1, 'ณัฏฐพร สาคร', 'อาบน้ำ', '2026-09-03 17:08:03', '2026-09-03 17:08:04', 1, '2026-09-03 17:08:04'),
(14, 1, 1, 'ณัฏฐพร สาคร', 'กินข้าว', '2026-09-03 17:08:07', '2026-09-03 17:08:11', 1, '2026-09-03 17:08:11'),
(15, 1, 1, 'ณัฏฐพร สาคร', 'สวัสดีวันเจ้าของทุกคนไปที่คัดสรรเชื้อวาสรรค์นี้เราจะไปวัดแล้วก็จะไปซื้อข้าวกินที่ตลาดแล้วก็จะไปเที่ยวที่เทอร์มินอลแล้วก็จะไปเรียนที่มทสแล้วก็จะไปตลาดประตู 4 แล้วก็จะไปประตู 1', '2026-09-03 17:20:03', '2026-09-03 17:20:20', 1, '2026-09-03 17:20:20'),
(16, 1, 3, 'พลอน ยินดีรัมย์', 'ณัฐพร ไปทำงานตรงนั้นนะ แบคอิน', '2026-09-03 17:21:32', '2026-09-03 17:21:35', 1, '2026-09-03 17:21:36'),
(17, 1, 3, 'พลอน ยินดีรัมย์', 'ทำให้มันเรียบร้อยทำให้มันเรียบร้อยนะ พรุ่งนี้เราต้องส่งแล้วก็พรีเซนต์กับอาจารย์ธาราเราต้องเริศ', '2026-09-03 17:21:37', '2026-09-03 17:21:47', 1, '2026-09-03 17:21:47'),
(18, 1, 3, 'พลอน ยินดีรัมย์', 'กอไก่ขไข่นี้แล้วคอกวัวของเราอ้ายจำได้มั้ย', '2026-09-03 17:22:08', '2026-09-03 17:22:13', 1, '2026-09-03 17:22:13'),
(19, 2, 1, 'ณัฏฐพร สาคร', 'สวัสดีค่ะ', '2026-09-04 03:03:02', '2026-09-04 03:03:03', 1, '2026-09-04 03:03:03'),
(20, 2, 1, 'ณัฏฐพร สาคร', 'วันนี้เราจะทำงาน', '2026-09-04 03:03:04', '2026-09-04 03:03:07', 1, '2026-09-04 03:03:07'),
(21, 2, 1, 'ณัฏฐพร สาคร', 'ก็จะขึ้น transcript อยู่ทางขวามือค่ะอาจารย์', '2026-09-04 03:03:08', '2026-09-04 03:03:11', 1, '2026-09-04 03:03:11'),
(22, 2, 3, 'พลอน ยินดีรัมย์', 'ค่ะ หนูก็จะพูดแล้ว สวัสดีค่ะหนูมาแล้วค่ะ', '2026-09-04 03:03:19', '2026-09-04 03:03:25', 1, '2026-09-04 03:03:25'),
(23, 2, 3, 'พลอน ยินดีรัมย์', 'ในไต้หวัน', '2026-09-04 12:09:55', '2026-09-04 12:09:55', 1, '2026-09-04 12:09:55'),
(24, 2, 1, 'ณัฏฐพร สาคร', 'พรุ่งนี้พรทำ Report ให้เสร็จ', '2026-09-04 13:54:44', '2026-09-04 13:54:48', 1, '2026-09-04 13:54:48'),
(25, 2, 1, 'ณัฏฐพร สาคร', 'กลอน', '2026-09-04 13:54:53', '2026-09-04 13:54:53', 1, '2026-09-04 13:54:53'),
(26, 2, 1, 'ณัฏฐพร สาคร', 'กลอนไม่ใช่กลอน', '2026-09-04 13:54:56', '2026-09-04 13:54:57', 1, '2026-09-04 13:54:57'),
(27, 2, 1, 'ณัฏฐพร สาคร', 'กลอน', '2026-09-04 13:54:59', '2026-09-04 13:54:59', 1, '2026-09-04 13:54:59'),
(28, 2, 1, 'ณัฏฐพร สาคร', 'ทดสอบมิตติ้งอีกครั้ง', '2026-09-04 13:57:35', '2026-09-04 13:57:38', 1, '2026-09-04 13:57:38'),
(29, 2, 1, 'ณัฏฐพร สาคร', 'พรุ่งนี้ต้องสรุปให้เสร็จนะ', '2026-09-04 13:57:39', '2026-09-04 13:57:42', 1, '2026-09-04 13:57:42'),
(30, 2, 1, 'ณัฏฐพร สาคร', 'ทำพรุ่งนี้ทำงานได้ไหม', '2026-09-05 12:40:45', '2026-09-05 12:40:48', 1, '2026-09-05 12:40:48'),
(31, 2, 1, 'ณัฏฐพร สาคร', 'พร', '2026-09-05 12:40:49', '2026-09-05 12:40:50', 1, '2026-09-05 12:40:50'),
(32, 2, 1, 'ณัฏฐพร สาคร', 'คุณพรยินดีรำทำงานนะ', '2026-09-05 12:40:51', '2026-09-05 12:40:53', 1, '2026-09-05 12:40:53'),
(33, 2, 1, 'ณัฏฐพร สาคร', 'จ๊ะพรุ่งนี้', '2026-09-05 12:40:55', '2026-09-05 12:40:57', 1, '2026-09-05 12:40:57'),
(34, 2, 1, 'ณัฏฐพร สาคร', 'คิดว่า API จะเสร็จวันไหนเราก็แบกเอ็นฟอนต์เป็นยังไงบ้างตอนนี้ถึงไหนแล้วทำส่วนของแดชบอร์ดได้ไหมส่งวันที่ 15 เนาะโอเคของเดือนนี้จ้าโอเคนะ', '2026-09-05 12:41:02', '2026-09-05 12:41:20', 1, '2026-09-05 12:41:20'),
(35, 2, 3, 'พลอน ยินดีรัมย์', 'โอเคค่ะ เดี๋ยวจะเริ่มทำแบล็คเอ็นนะคะ แล้วก็เรดเอพีไอของแดชบอร์ดให้ค่ะ จะส่งภายในวันที่ 15', '2026-09-05 12:41:42', '2026-09-05 12:41:51', 1, '2026-09-05 12:41:52'),
(36, 1, 3, 'พลอน ยินดีรัมย์', 'ไปทำงา น นะ งานที่ได้รับมอบหมายอะ', '2026-09-05 14:37:53', '2026-09-05 14:37:55', 1, '2026-09-05 14:37:55'),
(37, 1, 3, 'พลอน ยินดีรัมย์', 'เอ่อ ไปทำหน้า dashport แล้วก็ไปทำพวก rest api เชื่อมต่อฐานข้อมูลให้เรียบร้อยส่งวันที่ 20 มกรา 2570 โอเคนะ', '2026-09-05 14:37:56', '2026-09-05 14:38:10', 1, '2026-09-05 14:38:10');

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `notification_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `title` varchar(200) NOT NULL,
  `message` text DEFAULT NULL,
  `notification_type` varchar(80) DEFAULT NULL,
  `is_read` tinyint(1) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `actor_user_id` int(11) DEFAULT NULL,
  `workspace_id` int(11) DEFAULT NULL,
  `project_id` int(11) DEFAULT NULL,
  `meeting_id` int(11) DEFAULT NULL,
  `task_id` int(11) DEFAULT NULL,
  `invitation_id` int(11) DEFAULT NULL,
  `event_type` varchar(80) DEFAULT NULL,
  `link` varchar(500) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `ownership_transfer_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `notifications`
--

INSERT INTO `notifications` (`notification_id`, `user_id`, `title`, `message`, `notification_type`, `is_read`, `created_at`, `actor_user_id`, `workspace_id`, `project_id`, `meeting_id`, `task_id`, `invitation_id`, `event_type`, `link`, `description`, `ownership_transfer_id`) VALUES
(1, 1, 'พลอน ยินดีรัมย์ invited you to join MeetFlow AI', 'Join this workspace to collaborate on projects, meetings and tasks.', 'workspace_invitation', 1, '2026-09-03 13:30:16', 3, 1, NULL, NULL, NULL, 1, 'workspace_invitation', NULL, 'Join this workspace to collaborate on projects, meetings and tasks.', NULL),
(2, 3, 'ณัฏฐพร accepted your invitation', 'ณัฏฐพร สาคร joined MeetFlow AI.', 'workspace_invitation_accepted', 1, '2026-09-03 13:32:11', 1, 1, NULL, NULL, NULL, 1, 'workspace_invitation_accepted', '/workspace', 'ณัฏฐพร สาคร joined MeetFlow AI.', NULL),
(4, 3, 'ณัฏฐพร สาคร invited you to join MeetFlow AI', 'Join this workspace to collaborate on projects, meetings and tasks.', 'workspace_invitation', 1, '2026-09-03 15:07:13', 1, 1, NULL, NULL, NULL, 2, 'workspace_invitation', NULL, 'Join this workspace to collaborate on projects, meetings and tasks.', NULL),
(5, 1, 'พลอน accepted your invitation', 'พลอน ยินดีรัมย์ joined MeetFlow AI.', 'workspace_invitation_accepted', 1, '2026-09-03 15:07:41', 3, 1, NULL, NULL, NULL, 2, 'workspace_invitation_accepted', '/workspace', 'พลอน ยินดีรัมย์ joined MeetFlow AI.', NULL),
(6, 3, 'You have been asked to become the owner of MeetFlow AI', 'MeetFlow AI', 'workspace_ownership_transfer', 1, '2026-09-03 15:08:16', 1, 1, NULL, NULL, NULL, NULL, 'workspace_ownership_transfer', '/workspace', 'MeetFlow AI', 1),
(7, 1, 'พลอน ยินดีรัมย์ invited you to join prempi', 'Join this workspace to collaborate on projects, meetings and tasks.', 'workspace_invitation', 1, '2026-09-03 15:34:39', 3, 2, NULL, NULL, NULL, 3, 'workspace_invitation', NULL, 'Join this workspace to collaborate on projects, meetings and tasks.', NULL),
(8, 3, 'ณัฏฐพร accepted your invitation', 'ณัฏฐพร สาคร joined prempi.', 'workspace_invitation_accepted', 1, '2026-09-03 15:35:28', 1, 2, NULL, NULL, NULL, 3, 'workspace_invitation_accepted', '/workspace', 'ณัฏฐพร สาคร joined prempi.', NULL),
(9, 1, 'พลอน added you to project rest api team', 'MeetFlow AI', 'project_member_added', 1, '2026-09-03 15:51:41', 3, 1, 1, NULL, NULL, NULL, 'project_member_added', '/projects/1', 'MeetFlow AI', NULL),
(10, 1, 'พลอน invited you to day one', 'Join day one in MeetFlow AI.', 'meeting_invitation', 1, '2026-09-03 15:54:03', 3, 1, 1, 1, NULL, NULL, 'meeting_invitation', '/meetings/1', 'Join day one in MeetFlow AI.', NULL),
(11, 1, 'พลอน assigned you a task: rest api task', 'MeetFlow AI · Due 0000-00-00', 'task_assigned', 1, '2026-09-03 18:38:53', 3, 1, 1, NULL, 1, NULL, 'task_assigned', '/tasks/1', 'MeetFlow AI · Due 0000-00-00', NULL),
(12, 1, 'พลอน marked rest api task as completed', 'MeetFlow AI · Due 0000-00-00', 'task_updated', 1, '2026-09-03 18:39:14', 3, 1, 1, NULL, 1, NULL, 'task_updated', '/tasks/1', 'MeetFlow AI · Due 0000-00-00', NULL),
(13, 1, 'พลอน marked rest api task as completed', 'MeetFlow AI · Due 0000-00-00', 'task_updated', 1, '2026-09-03 18:39:20', 3, 1, 1, NULL, 1, NULL, 'task_updated', '/tasks/1', 'MeetFlow AI · Due 0000-00-00', NULL),
(14, 1, 'พลอน marked rest api task as completed', 'MeetFlow AI · Due 0000-00-00', 'task_updated', 1, '2026-09-03 18:39:33', 3, 1, 1, NULL, 1, NULL, 'task_updated', '/tasks/1', 'MeetFlow AI · Due 0000-00-00', NULL),
(15, 1, 'พลอน assigned you a task: login and forgot password', 'MeetFlow AI · Due 0000-00-00', 'task_assigned', 1, '2026-09-03 18:41:17', 3, 1, 1, NULL, 2, NULL, 'task_assigned', '/tasks/2', 'MeetFlow AI · Due 0000-00-00', NULL),
(16, 1, 'พลอน marked rest api task as completed', 'MeetFlow AI · Due 0000-00-00', 'task_updated', 1, '2026-09-03 18:46:56', 3, 1, 1, NULL, 1, NULL, 'task_updated', '/tasks/1', 'MeetFlow AI · Due 0000-00-00', NULL),
(17, 1, 'พลอน marked login and forgot password as completed', 'MeetFlow AI · Due 0000-00-00', 'task_updated', 1, '2026-09-03 18:57:03', 3, 1, 1, NULL, 2, NULL, 'task_updated', '/tasks/2', 'MeetFlow AI · Due 0000-00-00', NULL),
(18, 1, 'พลอน marked login and forgot password as completed', 'MeetFlow AI · Due 0000-00-00', 'task_updated', 1, '2026-09-03 19:07:08', 3, 1, 1, NULL, 2, NULL, 'task_updated', '/tasks/2', 'MeetFlow AI · Due 0000-00-00', NULL),
(19, 3, 'ณัฏฐพร commented on login and forgot password', 'good', 'task_commented', 1, '2026-09-03 19:38:54', 1, 1, 1, NULL, 2, NULL, 'task_commented', '/tasks/2', 'good', NULL),
(20, 1, 'พลอน marked login and forgot password as completed', 'MeetFlow AI', 'task_updated', 1, '2026-09-03 19:48:51', 3, 1, 1, NULL, 2, NULL, 'task_updated', '/tasks/2', 'MeetFlow AI', NULL),
(21, 1, 'พลอน mentioned you on login and forgot password', '@ณัฏฐพร สาคร Thank!', 'task_commented', 1, '2026-09-03 19:49:31', 3, 1, 1, NULL, 2, NULL, 'task_commented', '/tasks/2', '@ณัฏฐพร สาคร Thank!', NULL),
(22, 3, 'ณัฏฐพร changed the deadline for register', 'MeetFlow AI · Due 2026-09-18', 'task_updated', 1, '2026-09-03 20:33:41', 1, 1, 1, NULL, 3, NULL, 'task_updated', '/tasks/3', 'MeetFlow AI · Due 2026-09-18', NULL),
(23, 3, 'ณัฏฐพร changed the deadline for register', 'MeetFlow AI · Due 2026-09-19', 'task_updated', 1, '2026-09-03 20:38:31', 1, 1, 1, NULL, 3, NULL, 'task_updated', '/tasks/3', 'MeetFlow AI · Due 2026-09-19', NULL),
(24, 3, 'ณัฏฐพร marked register as completed', 'MeetFlow AI · Due 2026-09-19', 'task_updated', 1, '2026-09-03 20:53:54', 1, 1, 1, NULL, 3, NULL, 'task_updated', '/tasks/3', 'MeetFlow AI · Due 2026-09-19', NULL),
(27, 1, 'พลอน invited you to meeting หกดเ้่', 'Join หกดเ้่ in MeetFlow AI.', 'meeting_invitation', 1, '2026-09-04 03:01:56', 3, 1, 1, 2, NULL, NULL, 'meeting_invitation', '/meetings/2', 'Join หกดเ้่ in MeetFlow AI.', NULL),
(28, 1, 'You were assigned a new task: 5555', 'MeetFlow AI · Due 2026-09-12', 'task_assigned', 1, '2026-09-05 12:46:23', 3, 1, 1, NULL, 5, NULL, 'task_assigned', '/tasks/5', 'MeetFlow AI · Due 2026-09-12', NULL),
(29, 1, 'พลอน changed the status of rest api team to In Progress', 'MeetFlow AI · Due 2026-11-11', 'project_updated', 1, '2026-09-05 15:24:32', 3, 1, 1, NULL, NULL, NULL, 'project_updated', '/projects/1', 'MeetFlow AI · Due 2026-11-11', NULL),
(30, 1, 'พลอน changed the status of rest api team to At Risk', 'MeetFlow AI · Due 2026-11-11', 'project_updated', 1, '2026-09-05 15:25:13', 3, 1, 1, NULL, NULL, NULL, 'project_updated', '/projects/1', 'MeetFlow AI · Due 2026-11-11', NULL),
(31, 1, 'พลอน changed the status of rest api team to Completed', 'MeetFlow AI · Due 2026-11-11', 'project_updated', 1, '2026-09-05 15:33:17', 3, 1, 1, NULL, NULL, NULL, 'project_updated', '/projects/1', 'MeetFlow AI · Due 2026-11-11', NULL),
(32, 1, 'พลอน changed the status of rest api team to Planning', 'MeetFlow AI · Due 2026-11-11', 'project_updated', 1, '2026-09-05 15:33:25', 3, 1, 1, NULL, NULL, NULL, 'project_updated', '/projects/1', 'MeetFlow AI · Due 2026-11-11', NULL),
(33, 1, 'พลอน changed the status of rest api team to In Progress', 'MeetFlow AI · Due 2026-11-11', 'project_updated', 1, '2026-09-05 15:33:34', 3, 1, 1, NULL, NULL, NULL, 'project_updated', '/projects/1', 'MeetFlow AI · Due 2026-11-11', NULL),
(34, 3, 'ณัฏฐพร added you to project ผปแกอดเิ้่าร', 'MeetFlow AI', 'project_member_added', 0, '2026-09-05 17:49:08', 1, 1, 2, NULL, NULL, NULL, 'project_member_added', '/projects/2', 'MeetFlow AI', NULL),
(35, 1, 'Missed meeting call from พลอน', 'หกดเ้่ · MeetFlow AI', 'meeting_missed_call', 0, '2026-09-05 18:34:45', 3, 1, 1, 2, NULL, NULL, 'meeting_missed_call', '/meetings/2/room', 'หกดเ้่ · MeetFlow AI', NULL),
(36, 1, 'พลอน changed the status of rest api team to At Risk', 'MeetFlow AI · Due 2026-11-11', 'project_updated', 0, '2026-09-05 19:02:52', 3, 1, 1, NULL, NULL, NULL, 'project_updated', '/projects/1', 'MeetFlow AI · Due 2026-11-11', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `projects`
--

CREATE TABLE `projects` (
  `project_id` int(11) NOT NULL,
  `workspace_id` int(11) NOT NULL,
  `project_name` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `status` enum('planning','in_progress','completed','on_hold') DEFAULT 'planning',
  `start_date` date DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `created_by` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `projects`
--

INSERT INTO `projects` (`project_id`, `workspace_id`, `project_name`, `description`, `status`, `start_date`, `due_date`, `created_by`, `created_at`, `updated_at`) VALUES
(1, 1, 'rest api team', '', 'on_hold', '2026-09-03', '2026-11-11', 3, '2026-09-03 15:51:41', '2026-09-05 19:02:52'),
(2, 1, 'ผปแกอดเิ้่าร', 'หกดเ้่าส', 'in_progress', '2026-09-06', '2027-01-30', 1, '2026-09-05 17:49:08', '2026-09-05 17:49:08');

-- --------------------------------------------------------

--
-- Table structure for table `project_members`
--

CREATE TABLE `project_members` (
  `project_member_id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `project_role` enum('owner','member') DEFAULT 'member',
  `joined_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `project_members`
--

INSERT INTO `project_members` (`project_member_id`, `project_id`, `user_id`, `project_role`, `joined_at`) VALUES
(1, 1, 3, 'owner', '2026-09-03 15:51:41'),
(2, 1, 1, 'member', '2026-09-03 15:51:41'),
(3, 2, 1, 'owner', '2026-09-05 17:49:08'),
(4, 2, 3, 'member', '2026-09-05 17:49:08');

-- --------------------------------------------------------

--
-- Table structure for table `report_exports`
--

CREATE TABLE `report_exports` (
  `report_export_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `workspace_id` int(11) DEFAULT NULL,
  `project_id` int(11) DEFAULT NULL,
  `report_type` varchar(50) NOT NULL,
  `file_name` varchar(255) NOT NULL,
  `filters_json` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`filters_json`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `report_exports`
--

INSERT INTO `report_exports` (`report_export_id`, `user_id`, `workspace_id`, `project_id`, `report_type`, `file_name`, `filters_json`, `created_at`) VALUES
(1, 1, 1, NULL, 'tasks', 'meetflow-task-report-meetflow-ai-2026-09-03.xlsx', '{\"reportType\":\"tasks\",\"workspaceId\":1,\"projectId\":null,\"status\":null,\"priority\":null,\"assigneeId\":null,\"taskIds\":[],\"taskScope\":\"all\",\"meetingStatus\":null,\"dateRange\":{\"type\":\"all\",\"start\":null,\"end\":null}}', '2026-09-03 21:05:02');

-- --------------------------------------------------------

--
-- Table structure for table `tasks`
--

CREATE TABLE `tasks` (
  `task_id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `meeting_id` int(11) DEFAULT NULL,
  `title` varchar(200) NOT NULL,
  `description` text DEFAULT NULL,
  `assigned_to` int(11) DEFAULT NULL,
  `status` enum('todo','in_progress','done') NOT NULL DEFAULT 'todo',
  `priority` enum('low','medium','high') DEFAULT 'medium',
  `due_date` date DEFAULT NULL,
  `is_ai_generated` tinyint(1) DEFAULT 0,
  `created_by` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `tasks`
--

INSERT INTO `tasks` (`task_id`, `project_id`, `meeting_id`, `title`, `description`, `assigned_to`, `status`, `priority`, `due_date`, `is_ai_generated`, `created_by`, `created_at`, `updated_at`) VALUES
(1, 1, NULL, 'rest api task', '', 1, 'done', 'medium', '2026-09-10', 0, 3, '2026-09-03 18:38:52', '2026-09-03 20:53:51'),
(2, 1, NULL, 'login and forgot password', '', 1, 'done', 'medium', '2026-09-27', 0, 3, '2026-09-03 18:41:17', '2026-09-03 20:38:53'),
(3, 1, NULL, 'register', '', 3, 'done', 'low', '2026-09-19', 0, 3, '2026-09-03 18:56:58', '2026-09-03 20:53:54'),
(4, 1, NULL, 'ux-ui', '', 1, 'done', 'low', '2026-09-18', 0, 1, '2026-09-03 20:26:32', '2026-09-03 20:27:49'),
(5, 1, NULL, '5555', '', 1, 'todo', 'medium', '2026-09-12', 0, 3, '2026-09-05 12:46:23', '2026-09-05 12:46:23'),
(6, 1, NULL, 'พัฒนา Backend และ REST API สำหรับ Dashboard', 'เริ่มต้นพัฒนาส่วนของ Backend และ REST API สำหรับ Dashboard และส่งมอบงานภายในวันที่ 15 กันยายน 2026', 3, 'in_progress', 'high', '2026-09-15', 0, 3, '2026-09-05 14:48:11', '2026-09-05 14:59:37');

-- --------------------------------------------------------

--
-- Table structure for table `task_comments`
--

CREATE TABLE `task_comments` (
  `comment_id` int(11) NOT NULL,
  `task_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `body` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `task_comments`
--

INSERT INTO `task_comments` (`comment_id`, `task_id`, `user_id`, `body`, `created_at`) VALUES
(1, 2, 1, 'good job!', '2026-09-03 19:26:07'),
(2, 2, 1, 'good', '2026-09-03 19:38:54'),
(3, 2, 3, '@[ณัฏฐพร สาคร](user:1) Thank!', '2026-09-03 19:49:31');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `user_id` int(11) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `profile_image` varchar(255) DEFAULT NULL,
  `job_title` varchar(150) DEFAULT NULL,
  `timezone` varchar(100) NOT NULL DEFAULT 'Asia/Bangkok',
  `role` enum('admin','user') DEFAULT 'user',
  `status` enum('active','inactive') DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`user_id`, `full_name`, `email`, `password_hash`, `profile_image`, `job_title`, `timezone`, `role`, `status`, `created_at`, `updated_at`) VALUES
(1, 'ณัฏฐพร สาคร', 'b6740443@g.sut.ac.th', '$2b$10$GV3lUi0It0/lB0XgrGcepeNEHtPI.V0Ny/Dq7FxkayKZ9dJ9hRKbq', '/uploads/profiles/user-1-1788260419043.jpg', '', 'Asia/Bangkok', 'user', 'active', '2026-09-01 10:02:29', '2026-09-01 11:00:28'),
(2, 'Weekly Empty', 'weekly.empty.1788260891183@example.com', '$2b$10$GbGHw.LMEJ/TMUJljZIQmOc3G0F6NUV5spdQfhj0U7aHXYuGqRCiS', NULL, NULL, 'Asia/Bangkok', 'user', 'active', '2026-09-01 11:08:14', '2026-09-01 11:08:14'),
(3, 'พลอน ยินดีรัมย์', 'zntwoz@gmail.com', '$2b$10$rZ2T./thDb8oH5bLgltxrOHNNMyr3lwnFFcJJwWZzd23RQPzMm2/G', NULL, NULL, 'Asia/Bangkok', 'user', 'active', '2026-09-01 14:04:29', '2026-09-01 14:04:29'),
(4, 'เปรม น่ารัก', 'b6702359@g.sut.ac.th', '$2b$10$LqubQZ/osgl8tcJrLdc9.ONjyo3lV/7ZN3MhPj4hHi2JfmXY3yY/S', NULL, NULL, 'Asia/Bangkok', 'user', 'active', '2026-09-04 15:00:20', '2026-09-04 15:00:20'),
(5, 'MeetFlow Admin', 'admin@meetflow.ai', '$2b$10$9GT2DOVnsnVB8fxETYrbC.v55ev4f0364vQaU1ZoClJp/jEMoUkUO', NULL, NULL, 'Asia/Bangkok', 'admin', 'active', '2026-09-06 10:49:00', '2026-09-06 10:49:00');

-- --------------------------------------------------------

--
-- Table structure for table `workspaces`
--

CREATE TABLE `workspaces` (
  `workspace_id` int(11) NOT NULL,
  `workspace_name` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `owner_id` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `image_url` varchar(500) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `workspaces`
--

INSERT INTO `workspaces` (`workspace_id`, `workspace_name`, `description`, `owner_id`, `created_at`, `updated_at`, `image_url`) VALUES
(1, 'MeetFlow AI', 'web app', 1, '2026-09-03 13:29:27', '2026-09-03 14:00:24', NULL),
(2, 'prempi', '', 3, '2026-09-03 15:34:33', '2026-09-03 15:34:33', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `workspace_invitations`
--

CREATE TABLE `workspace_invitations` (
  `workspace_invitation_id` int(11) NOT NULL,
  `workspace_id` int(11) NOT NULL,
  `invited_user_id` int(11) NOT NULL,
  `invited_by` int(11) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `responded_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `workspace_invitations`
--

INSERT INTO `workspace_invitations` (`workspace_invitation_id`, `workspace_id`, `invited_user_id`, `invited_by`, `status`, `created_at`, `responded_at`) VALUES
(1, 1, 1, 3, 'accepted', '2026-09-03 13:30:16', '2026-09-03 13:32:11'),
(2, 1, 3, 1, 'accepted', '2026-09-03 15:07:13', '2026-09-03 15:07:40'),
(3, 2, 1, 3, 'accepted', '2026-09-03 15:34:39', '2026-09-03 15:35:28');

-- --------------------------------------------------------

--
-- Table structure for table `workspace_members`
--

CREATE TABLE `workspace_members` (
  `workspace_member_id` int(11) NOT NULL,
  `workspace_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `member_role` enum('owner','member') DEFAULT 'member',
  `joined_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `workspace_members`
--

INSERT INTO `workspace_members` (`workspace_member_id`, `workspace_id`, `user_id`, `member_role`, `joined_at`) VALUES
(2, 1, 1, 'owner', '2026-09-03 13:32:11'),
(3, 1, 3, 'member', '2026-09-03 15:07:40'),
(4, 2, 3, 'owner', '2026-09-03 15:34:33'),
(5, 2, 1, 'member', '2026-09-03 15:35:28');

-- --------------------------------------------------------

--
-- Table structure for table `workspace_ownership_transfers`
--

CREATE TABLE `workspace_ownership_transfers` (
  `ownership_transfer_id` int(11) NOT NULL,
  `workspace_id` int(11) NOT NULL,
  `from_user_id` int(11) NOT NULL,
  `to_user_id` int(11) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `responded_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `workspace_ownership_transfers`
--

INSERT INTO `workspace_ownership_transfers` (`ownership_transfer_id`, `workspace_id`, `from_user_id`, `to_user_id`, `status`, `created_at`, `responded_at`) VALUES
(1, 1, 1, 3, 'pending', '2026-09-03 15:08:16', NULL);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `ai_action_items`
--
ALTER TABLE `ai_action_items`
  ADD PRIMARY KEY (`action_item_id`),
  ADD KEY `meeting_id` (`meeting_id`),
  ADD KEY `suggested_assignee` (`suggested_assignee`),
  ADD KEY `task_id` (`task_id`);

--
-- Indexes for table `attachments`
--
ALTER TABLE `attachments`
  ADD PRIMARY KEY (`attachment_id`),
  ADD KEY `project_id` (`project_id`),
  ADD KEY `meeting_id` (`meeting_id`),
  ADD KEY `task_id` (`task_id`),
  ADD KEY `uploaded_by` (`uploaded_by`);

--
-- Indexes for table `direct_messages`
--
ALTER TABLE `direct_messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_sender_recipient_created` (`sender_user_id`,`recipient_user_id`,`created_at`),
  ADD KEY `idx_recipient_created` (`recipient_user_id`,`created_at`);

--
-- Indexes for table `meetings`
--
ALTER TABLE `meetings`
  ADD PRIMARY KEY (`meeting_id`),
  ADD KEY `project_id` (`project_id`),
  ADD KEY `created_by` (`created_by`);

--
-- Indexes for table `meeting_action_items`
--
ALTER TABLE `meeting_action_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_meeting` (`meeting_id`),
  ADD KEY `idx_converted_task` (`converted_task_id`);

--
-- Indexes for table `meeting_call_invitations`
--
ALTER TABLE `meeting_call_invitations`
  ADD PRIMARY KEY (`meeting_call_id`),
  ADD KEY `idx_callee_status` (`callee_user_id`,`status`),
  ADD KEY `idx_meeting_status` (`meeting_id`,`status`);

--
-- Indexes for table `meeting_messages`
--
ALTER TABLE `meeting_messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_meeting_created` (`meeting_id`,`created_at`),
  ADD KEY `idx_sender` (`sender_user_id`);

--
-- Indexes for table `meeting_participants`
--
ALTER TABLE `meeting_participants`
  ADD PRIMARY KEY (`meeting_participant_id`),
  ADD UNIQUE KEY `meeting_id` (`meeting_id`,`user_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `meeting_summaries`
--
ALTER TABLE `meeting_summaries`
  ADD PRIMARY KEY (`summary_id`),
  ADD UNIQUE KEY `uq_meeting_summary_session` (`meeting_id`,`session_date`);

--
-- Indexes for table `meeting_transcripts`
--
ALTER TABLE `meeting_transcripts`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_meeting_created` (`meeting_id`,`created_at`),
  ADD KEY `idx_meeting_user` (`meeting_id`,`user_id`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`notification_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `projects`
--
ALTER TABLE `projects`
  ADD PRIMARY KEY (`project_id`),
  ADD KEY `workspace_id` (`workspace_id`),
  ADD KEY `created_by` (`created_by`);

--
-- Indexes for table `project_members`
--
ALTER TABLE `project_members`
  ADD PRIMARY KEY (`project_member_id`),
  ADD UNIQUE KEY `project_id` (`project_id`,`user_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `report_exports`
--
ALTER TABLE `report_exports`
  ADD PRIMARY KEY (`report_export_id`);

--
-- Indexes for table `tasks`
--
ALTER TABLE `tasks`
  ADD PRIMARY KEY (`task_id`),
  ADD KEY `project_id` (`project_id`),
  ADD KEY `meeting_id` (`meeting_id`),
  ADD KEY `assigned_to` (`assigned_to`),
  ADD KEY `created_by` (`created_by`);

--
-- Indexes for table `task_comments`
--
ALTER TABLE `task_comments`
  ADD PRIMARY KEY (`comment_id`),
  ADD KEY `idx_task_comments_task` (`task_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`user_id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indexes for table `workspaces`
--
ALTER TABLE `workspaces`
  ADD PRIMARY KEY (`workspace_id`),
  ADD KEY `fk_workspace_owner` (`owner_id`);

--
-- Indexes for table `workspace_invitations`
--
ALTER TABLE `workspace_invitations`
  ADD PRIMARY KEY (`workspace_invitation_id`),
  ADD KEY `idx_invited_status` (`invited_user_id`,`status`),
  ADD KEY `idx_workspace_status` (`workspace_id`,`status`);

--
-- Indexes for table `workspace_members`
--
ALTER TABLE `workspace_members`
  ADD PRIMARY KEY (`workspace_member_id`),
  ADD UNIQUE KEY `workspace_id` (`workspace_id`,`user_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `workspace_ownership_transfers`
--
ALTER TABLE `workspace_ownership_transfers`
  ADD PRIMARY KEY (`ownership_transfer_id`),
  ADD KEY `idx_workspace_status` (`workspace_id`,`status`),
  ADD KEY `idx_to_status` (`to_user_id`,`status`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `ai_action_items`
--
ALTER TABLE `ai_action_items`
  MODIFY `action_item_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `attachments`
--
ALTER TABLE `attachments`
  MODIFY `attachment_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `direct_messages`
--
ALTER TABLE `direct_messages`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `meetings`
--
ALTER TABLE `meetings`
  MODIFY `meeting_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `meeting_action_items`
--
ALTER TABLE `meeting_action_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `meeting_call_invitations`
--
ALTER TABLE `meeting_call_invitations`
  MODIFY `meeting_call_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `meeting_messages`
--
ALTER TABLE `meeting_messages`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `meeting_participants`
--
ALTER TABLE `meeting_participants`
  MODIFY `meeting_participant_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `meeting_summaries`
--
ALTER TABLE `meeting_summaries`
  MODIFY `summary_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `meeting_transcripts`
--
ALTER TABLE `meeting_transcripts`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=38;

--
-- AUTO_INCREMENT for table `notifications`
--
ALTER TABLE `notifications`
  MODIFY `notification_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=37;

--
-- AUTO_INCREMENT for table `projects`
--
ALTER TABLE `projects`
  MODIFY `project_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `project_members`
--
ALTER TABLE `project_members`
  MODIFY `project_member_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `report_exports`
--
ALTER TABLE `report_exports`
  MODIFY `report_export_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `tasks`
--
ALTER TABLE `tasks`
  MODIFY `task_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `task_comments`
--
ALTER TABLE `task_comments`
  MODIFY `comment_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `user_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `workspaces`
--
ALTER TABLE `workspaces`
  MODIFY `workspace_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `workspace_invitations`
--
ALTER TABLE `workspace_invitations`
  MODIFY `workspace_invitation_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `workspace_members`
--
ALTER TABLE `workspace_members`
  MODIFY `workspace_member_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `workspace_ownership_transfers`
--
ALTER TABLE `workspace_ownership_transfers`
  MODIFY `ownership_transfer_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `ai_action_items`
--
ALTER TABLE `ai_action_items`
  ADD CONSTRAINT `ai_action_items_ibfk_1` FOREIGN KEY (`meeting_id`) REFERENCES `meetings` (`meeting_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `ai_action_items_ibfk_2` FOREIGN KEY (`suggested_assignee`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `ai_action_items_ibfk_3` FOREIGN KEY (`task_id`) REFERENCES `tasks` (`task_id`) ON DELETE SET NULL;

--
-- Constraints for table `attachments`
--
ALTER TABLE `attachments`
  ADD CONSTRAINT `attachments_ibfk_1` FOREIGN KEY (`project_id`) REFERENCES `projects` (`project_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `attachments_ibfk_2` FOREIGN KEY (`meeting_id`) REFERENCES `meetings` (`meeting_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `attachments_ibfk_3` FOREIGN KEY (`task_id`) REFERENCES `tasks` (`task_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `attachments_ibfk_4` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `meetings`
--
ALTER TABLE `meetings`
  ADD CONSTRAINT `meetings_ibfk_1` FOREIGN KEY (`project_id`) REFERENCES `projects` (`project_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `meetings_ibfk_2` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `meeting_participants`
--
ALTER TABLE `meeting_participants`
  ADD CONSTRAINT `meeting_participants_ibfk_1` FOREIGN KEY (`meeting_id`) REFERENCES `meetings` (`meeting_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `meeting_participants_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `meeting_summaries`
--
ALTER TABLE `meeting_summaries`
  ADD CONSTRAINT `meeting_summaries_ibfk_1` FOREIGN KEY (`meeting_id`) REFERENCES `meetings` (`meeting_id`) ON DELETE CASCADE;

--
-- Constraints for table `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `projects`
--
ALTER TABLE `projects`
  ADD CONSTRAINT `projects_ibfk_1` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces` (`workspace_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `projects_ibfk_2` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `project_members`
--
ALTER TABLE `project_members`
  ADD CONSTRAINT `project_members_ibfk_1` FOREIGN KEY (`project_id`) REFERENCES `projects` (`project_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `project_members_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `tasks`
--
ALTER TABLE `tasks`
  ADD CONSTRAINT `tasks_ibfk_1` FOREIGN KEY (`project_id`) REFERENCES `projects` (`project_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `tasks_ibfk_2` FOREIGN KEY (`meeting_id`) REFERENCES `meetings` (`meeting_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `tasks_ibfk_3` FOREIGN KEY (`assigned_to`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `tasks_ibfk_4` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `workspaces`
--
ALTER TABLE `workspaces`
  ADD CONSTRAINT `fk_workspace_owner` FOREIGN KEY (`owner_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `workspace_members`
--
ALTER TABLE `workspace_members`
  ADD CONSTRAINT `workspace_members_ibfk_1` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces` (`workspace_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `workspace_members_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
