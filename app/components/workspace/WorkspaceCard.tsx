"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Users, MoreHorizontal, Crown, FolderKanban, Clock } from "lucide-react";

import ConfirmDialog from "@/app/components/ui/ConfirmDialog";
import Modal from "@/app/components/ui/Modal";
import WorkspaceAvatar from "@/app/components/ui/WorkspaceAvatar";
import { useApp } from "@/app/context/AppContext";
import { useToast } from "@/app/components/ui/Toast";
import { api } from "@/app/lib/api";

type WorkspaceCardProps = {
  id: string;
  name: string;
  owner: string;
  plan: string;
  members: number;
  projects: number;
  color: string;
  imageUrl?: string | null;
  active?: boolean;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
};

export default function WorkspaceCard({
  id,
  name,
  owner,
  plan,
  members,
  projects,
  color: _color,
  imageUrl = null,
  active = false,
  menuOpen,
  onToggleMenu,
  onCloseMenu,
}: WorkspaceCardProps) {
  const { setActiveWorkspace, updateWorkspace, deleteWorkspace, uploadWorkspaceImage, removeWorkspaceImage } = useApp();
  const { showToast } = useToast();
  const canManage = owner.toLowerCase() === "owner";
  const [editOpen, setEditOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editName, setEditName] = useState(name);
  const [editDescription, setEditDescription] = useState("");
  const [menuCoords, setMenuCoords] = useState({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingOwnerName, setPendingOwnerName] = useState<string | null>(null);

  useEffect(() => {
    const workspaceId = Number(id);
    if (!Number.isInteger(workspaceId) || workspaceId <= 0) return;
    let cancelled = false;
    const load = () => {
      void api.pendingOwnershipTransfer(workspaceId).then((result) => {
        if (cancelled) return;
        setPendingOwnerName(
          result.ok && result.data ? result.data.to_full_name : null
        );
      });
    };
    load();
    window.addEventListener("mf-ownership-transfer-pending", load);
    return () => {
      cancelled = true;
      window.removeEventListener("mf-ownership-transfer-pending", load);
    };
  }, [active, id, owner, members]);

  useLayoutEffect(() => {
    if (!menuOpen) return;

    const updatePosition = () => {
      const button = buttonRef.current;
      if (!button) return;
      const rect = button.getBoundingClientRect();
      const width = 160;
      setMenuCoords({
        top: rect.bottom + 8,
        left: Math.max(8, rect.right - width),
      });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    document.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      document.removeEventListener("scroll", updatePosition, true);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      onCloseMenu();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [menuOpen, onCloseMenu]);

  return (
    <div
      className={`group relative overflow-visible rounded-3xl border bg-white p-6 transition-[border-color,box-shadow] duration-150 ${
        menuOpen ? "z-50" : "z-0"
      } ${
        active
          ? "border-blue-500 ring-2 ring-blue-100"
          : "border-gray-200 hover:border-blue-300"
      }`}
      onClick={() => {
        setActiveWorkspace(id);
      }}
    >
      <div className="relative flex items-start justify-between">
        <div className="flex items-center gap-4">
          <WorkspaceAvatar
            workspaceId={id}
            workspaceName={name}
            imageUrl={imageUrl}
            className="flex h-14 w-14 items-center justify-center rounded-2xl text-xl font-bold text-white shadow"
          />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{name}</h3>
            <div className="mt-1 flex items-center gap-2">
              {owner === "Owner" && (
                <Crown className="h-4 w-4 fill-amber-400 text-amber-400" />
              )}
              <span className="text-sm text-gray-500">{owner}</span>
              {plan ? (
                <>
                  <span className="text-gray-300">•</span>
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-600">
                    {plan}
                  </span>
                </>
              ) : null}
            </div>
            {pendingOwnerName ? (
              <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                <Clock className="h-3.5 w-3.5" />
                Waiting for {pendingOwnerName} to accept ownership
              </p>
            ) : null}
          </div>
        </div>

        {canManage ? (
        <div className="relative">
          <button
            ref={buttonRef}
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onToggleMenu();
            }}
            className="rounded-xl p-2 transition hover:bg-gray-100"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <MoreHorizontal size={18} className="text-gray-500" />
          </button>
        </div>
        ) : null}
      </div>

      <div className="my-6 border-t border-gray-100" />

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-2xl bg-gray-50 p-4">
          <div className="flex items-center gap-2 text-gray-500">
            <Users size={18} />
            <span className="text-sm">Members</span>
          </div>
          <p className="mt-2 text-2xl font-medium text-gray-900">{members}</p>
        </div>
        <div className="rounded-2xl bg-gray-50 p-4">
          <div className="flex items-center gap-2 text-gray-500">
            <FolderKanban size={18} />
            <span className="text-sm">Projects</span>
          </div>
          <p className="mt-2 text-2xl font-medium text-gray-900">{projects}</p>
        </div>
      </div>

      {canManage && menuOpen
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              className="fixed z-50 w-40 rounded-2xl border border-gray-100 bg-white p-2 shadow-lg"
              style={{ top: menuCoords.top, left: menuCoords.left }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-gray-50"
                onClick={(event) => {
                  event.stopPropagation();
                  onCloseMenu();
                  setEditName(name);
                  setEditOpen(true);
                }}
              >
                Edit
              </button>
              <button
                type="button"
                className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                onClick={(event) => {
                  event.stopPropagation();
                  onCloseMenu();
                  setConfirmOpen(true);
                }}
              >
                Delete
              </button>
            </div>,
            document.body
          )
        : null}

      {editOpen
        ? createPortal(
            <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title="Edit Workspace">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!editName.trim()) return;
            updateWorkspace(id, { name: editName.trim(), description: editDescription });
            setEditOpen(false);
            showToast("Workspace updated");
          }}
          className="space-y-4"
        >
          <div className="flex items-center gap-4">
            <WorkspaceAvatar
              workspaceId={id}
              workspaceName={editName || name}
              imageUrl={imageUrl}
              className="flex h-14 w-14 items-center justify-center rounded-2xl text-xl font-bold text-white shadow"
            />
            {owner === "Owner" ? (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="text-left text-sm font-semibold text-blue-600"
                >
                  Change image
                </button>
                {imageUrl ? (
                  <button
                    type="button"
                    onClick={async () => {
                      const message = await removeWorkspaceImage(id);
                      if (message) {
                        showToast(message, "error");
                        return;
                      }
                      showToast("Workspace image removed");
                    }}
                    className="text-left text-sm font-semibold text-red-600"
                  >
                    Remove image
                  </button>
                ) : null}
              </div>
            ) : null}
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                const message = await uploadWorkspaceImage(id, file);
                if (message) {
                  showToast(message, "error");
                  return;
                }
                showToast("Workspace image updated");
              }}
            />
          </div>
          <input
            value={editName}
            onChange={(event) => setEditName(event.target.value)}
            className="h-11 w-full rounded-full border border-slate-200 px-4 text-sm outline-none"
          />
          <textarea
            value={editDescription}
            onChange={(event) => setEditDescription(event.target.value)}
            rows={3}
            placeholder="Description"
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none"
          />
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="flex-1 rounded-full border py-2.5 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 rounded-full bg-blue-600 py-2.5 text-sm font-semibold text-white"
            >
              Save
            </button>
          </div>
        </form>
            </Modal>,
            document.body
          )
        : null}

      {confirmOpen
        ? createPortal(
            <ConfirmDialog
              isOpen={confirmOpen}
              onClose={() => setConfirmOpen(false)}
              onConfirm={() => {
                deleteWorkspace(id);
                showToast("Workspace deleted");
              }}
              title="Delete workspace?"
              message="This action cannot be undone."
            />,
            document.body
          )
        : null}
    </div>
  );
}
