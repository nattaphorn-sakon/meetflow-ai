"use client";

import { useState } from "react";
import {
  UserPlus,
  CheckSquare,
  Clock,
  Bell,
  Users,
  Video,
} from "lucide-react";

interface NotificationItem {
  id: string;
  title: string;
  desc: string;
  time: string;
  isUnread: boolean;
  type: "meeting" | "task" | "clock" | "bell" | "workspace" | "recap";
}

const initialNotifications: NotificationItem[] = [
  {
    id: "1",
    title: "Meeting Invitation",
    desc: "Sarah Johnson invited you to Q4 Strategy Planning",
    time: "5 min ago",
    isUnread: true,
    type: "meeting",
  },
  {
    id: "2",
    title: "Task Assigned",
    desc: "Setup CI/CD pipeline assigned to you by Sarah Johnson",
    time: "1 hr ago",
    isUnread: true,
    type: "task",
  },
  {
    id: "3",
    title: "Meeting Reminder",
    desc: "Design Review Sprint 12 starts in 30 minutes",
    time: "30 min ago",
    isUnread: true,
    type: "clock",
  },
  {
    id: "4",
    title: "Deadline Reminder",
    desc: "Mobile App v2 deadline is in 6 days (Jul 15)",
    time: "2 hr ago",
    isUnread: false,
    type: "bell",
  },
  {
    id: "5",
    title: "Workspace Invitation",
    desc: "James Lee invited you to join Side Project workspace",
    time: "3 hr ago",
    isUnread: false,
    type: "workspace",
  },
  {
    id: "6",
    title: "Task Completed",
    desc: "Priya Patel completed Design homepage mockup",
    time: "4 hr ago",
    isUnread: false,
    type: "task",
  },
  {
    id: "7",
    title: "Meeting Recap",
    desc: "AI summary for Q4 Product Roadmap is ready",
    time: "5 hr ago",
    isUnread: false,
    type: "recap",
  },
];

export default function NotificationsPage() {
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialNotifications);

  const unreadCount = notifications.filter((item) => item.isUnread).length;

  const filteredNotifications = notifications.filter((item) => {
    if (filter === "unread") return item.isUnread;
    return true;
  });

  // คลิกที่การ์ดเพื่อมาร์กเป็นอ่านแล้ว
  const markAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isUnread: false } : item
      )
    );
  };

  // เรนเดอร์ไอคอนและสีประจำการ์ด
  const renderIcon = (type: NotificationItem["type"]) => {
    switch (type) {
      case "meeting":
        return <UserPlus size={16} color="#8b5cf6" />;
      case "task":
        return <CheckSquare size={16} color="#eab308" />;
      case "clock":
        return <Clock size={16} color="#a16207" />;
      case "bell":
        return <Bell size={16} color="#f97316" />;
      case "workspace":
        return <Users size={16} color="#8b5cf6" />;
      case "recap":
        return <Video size={16} color="#3b82f6" />;
      default:
        return <Bell size={16} color="#6b7280" />;
    }
  };

  return (
    <div className="notifications-container">
      {/* PAGE HEADER */}
      <div className="page-header">
        <h1>Notifications</h1>
        <p>{unreadCount} unread</p>
      </div>

      {/* FILTER BUTTONS */}
      <div className="filter-buttons">
        <button
          className={`filter-btn ${filter === "all" ? "active" : ""}`}
          onClick={() => setFilter("all")}
          type="button"
        >
          All
        </button>
        <button
          className={`filter-btn ${filter === "unread" ? "active" : ""}`}
          onClick={() => setFilter("unread")}
          type="button"
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* NOTIFICATIONS LIST */}
      <div className="notifications-list">
        {filteredNotifications.map((item) => (
          <div
            key={item.id}
            className={`notification-card ${item.isUnread ? "unread" : ""}`}
            onClick={() => markAsRead(item.id)}
          >
            <div className={`icon-wrapper ${item.type}`}>
              {renderIcon(item.type)}
            </div>

            <div className="card-content">
              <div className="card-title-row">
                <span className="card-title">{item.title}</span>
                {item.isUnread && <span className="unread-dot" />}
              </div>
              <p className="card-desc">{item.desc}</p>
              <span className="card-time">{item.time}</span>
            </div>
          </div>
        ))}
      </div>

      {/* STYLES (MATCHING EXACT DESIGN) */}
      <style jsx>{`
        .notifications-container {
          max-width: 820px;
        }

        .page-header h1 {
          font-size: 20px;
          font-weight: 700;
          color: #111827;
          margin: 0 0 4px 0;
        }

        .page-header p {
          font-size: 13px;
          color: #6b7280;
          margin: 0 0 20px 0;
        }

        /* FILTER BUTTONS */
        .filter-buttons {
          display: flex;
          gap: 10px;
          margin-bottom: 24px;
        }

        .filter-btn {
          padding: 7px 20px;
          border-radius: 20px;
          font-size: 13px;
          font-weight: 500;
          border: 1px solid #e5e7eb;
          background: #ffffff;
          color: #374151;
          cursor: pointer;
          transition: all 150ms ease;
        }

        .filter-btn.active {
          background-color: #3b52f6;
          color: #ffffff;
          border-color: #3b52f6;
          font-weight: 600;
        }

        .filter-btn:hover:not(.active) {
          background-color: #f9fafb;
        }

        /* NOTIFICATIONS LIST */
        .notifications-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .notification-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 16px;
          display: flex;
          gap: 14px;
          cursor: pointer;
          transition: all 150ms ease;
        }

        /* UNREAD CARD STYLING (พาสเทลสีฟ้าตามภาพ) */
        .notification-card.unread {
          background-color: #f4f7ff;
          border-color: #c7d2fe;
        }

        .notification-card:hover {
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
        }

        .icon-wrapper {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          margin-top: 2px;
        }

        .icon-wrapper.meeting { background-color: #f3e8ff; }
        .icon-wrapper.task { background-color: #fef9c3; }
        .icon-wrapper.clock { background-color: #fef3c7; }
        .icon-wrapper.bell { background-color: #ffedd5; }
        .icon-wrapper.workspace { background-color: #f3e8ff; }
        .icon-wrapper.recap { background-color: #dbeafe; }

        .card-content {
          display: flex;
          flex-direction: column;
          gap: 2px;
          flex-grow: 1;
        }

        .card-title-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .card-title {
          font-size: 14px;
          font-weight: 700;
          color: #111827;
        }

        .unread-dot {
          width: 8px;
          height: 8px;
          background-color: #3b82f6;
          border-radius: 50%;
          display: inline-block;
        }

        .card-desc {
          margin: 0;
          font-size: 13px;
          color: #6b7280;
          line-height: 1.4;
        }

        .card-time {
          font-size: 11px;
          color: #9ca3af;
          margin-top: 4px;
        }
      `}</style>
    </div>
  );
}
