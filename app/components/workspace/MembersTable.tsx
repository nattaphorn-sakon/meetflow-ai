"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, MoreHorizontal, Clock } from "lucide-react";

import RoleBadge from "./RoleBadge";
import StatusBadge from "./StatusBadge";
import Modal from "@/app/components/ui/Modal";
import ConfirmDialog from "@/app/components/ui/ConfirmDialog";
import MemberEmailSearch from "@/app/components/members/MemberEmailSearch";
import UserAvatar from "@/app/components/ui/UserAvatar";
import ProfileLink from "@/app/components/ui/ProfileLink";
import { useLivePerson } from "@/app/hooks/useLivePerson";
import { useApp } from "@/app/context/AppContext";
import { useAuth } from "@/app/context/AuthContext";
import { useToast } from "@/app/components/ui/Toast";
import type { SearchUser } from "@/app/hooks/useMemberSearch";
import type { WorkspaceMember } from "@/app/types";
import { api, type PendingInvitationDto, type PendingOwnershipTransferDto } from "@/app/lib/api";

function MemberIdentity({ member }: { member: WorkspaceMember }) {
  const live = useLivePerson({
    userId: member.id,
    name: member.name,
    email: member.email,
    profileImage: member.profileImage,
  });
  return (
    <ProfileLink userId={member.userId ?? member.id} className="flex items-center gap-4">
      <UserAvatar
        profileLink={false}
        userId={member.id}
        src={live.profileImage}
        email={live.email}
        name={live.name}
        className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full font-semibold text-white"
      />
      <div className="min-w-0">
        <p className="truncate font-medium text-gray-900 hover:underline">{live.name}</p>
        <p className="truncate text-sm text-gray-500">{live.email}</p>
      </div>
    </ProfileLink>
  );
}

export default function MembersTable() {
  const {
    workspaceMembers,
    membersLoading,
    activeWorkspaceId,
    activeWorkspace,
    inviteMember,
    removeMember,
    transferWorkspaceOwner,
    acceptOwnershipTransfer,
    declineOwnershipTransfer,
  } = useApp();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [error, setError] = useState("");
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [menuCoords, setMenuCoords] = useState({ top: 0, left: 0 });
  const [addingId, setAddingId] = useState<number | null>(null);
  const [rows, setRows] = useState<WorkspaceMember[]>(workspaceMembers);
  const [pending, setPending] = useState<PendingInvitationDto[]>([]);
  const [pendingTransfer, setPendingTransfer] =
    useState<PendingOwnershipTransferDto | null>(null);
  const [transferBusy, setTransferBusy] = useState<"accept" | "decline" | null>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const menuRef = useRef<HTMLDivElement>(null);

  const currentUserId = user ? String(user.userId) : "";
  const isOwner = rows.some(
    (member) => member.id === currentUserId && member.role === "Owner"
  );
  const selectedRemove = rows.find((member) => member.id === removeId);
  const selectedOwner = rows.find((member) => member.id === ownerId);

  useEffect(() => {
    if (membersLoading && workspaceMembers.length === 0) return;
    setRows(workspaceMembers);
  }, [workspaceMembers, membersLoading]);

  useEffect(() => {
    if (!isOwner || !activeWorkspaceId) {
      setPending([]);
      return;
    }
    let cancelled = false;
    void api.workspaceInvitations(Number(activeWorkspaceId)).then((result) => {
      if (cancelled) return;
      if (result.ok && result.data) setPending(result.data);
      else setPending([]);
    });
    return () => {
      cancelled = true;
    };
  }, [isOwner, activeWorkspaceId, workspaceMembers.length]);

  const loadPendingTransfer = () => {
    if (!activeWorkspaceId) {
      setPendingTransfer(null);
      return;
    }
    const workspaceId = Number(activeWorkspaceId);
    if (!Number.isInteger(workspaceId) || workspaceId <= 0) {
      setPendingTransfer(null);
      return;
    }
    void api.pendingOwnershipTransfer(workspaceId).then((result) => {
      setPendingTransfer(result.ok ? result.data ?? null : null);
    });
  };

  useEffect(() => {
    if (!activeWorkspaceId) {
      setPendingTransfer(null);
      return;
    }
    let cancelled = false;
    const workspaceId = Number(activeWorkspaceId);
    if (!Number.isInteger(workspaceId) || workspaceId <= 0) {
      setPendingTransfer(null);
      return;
    }
    void api.pendingOwnershipTransfer(workspaceId).then((result) => {
      if (cancelled) return;
      setPendingTransfer(result.ok ? result.data ?? null : null);
    });
    return () => {
      cancelled = true;
    };
  }, [activeWorkspaceId, workspaceMembers]);

  useLayoutEffect(() => {
    if (!menuId) return;
    const updatePosition = () => {
      const button = buttonRefs.current[menuId];
      if (!button) return;
      const rect = button.getBoundingClientRect();
      const width = 176;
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
  }, [menuId]);

  useEffect(() => {
    if (!menuId) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target)) return;
      if (buttonRefs.current[menuId]?.contains(target)) return;
      setMenuId(null);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuId(null);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuId]);

  const handleAdd = async (found: SearchUser) => {
    setError("");
    if (user && found.user_id === user.userId) {
      setError("You are already a member");
      return;
    }
    const already = rows.some(
      (member) => member.email.toLowerCase() === found.email.toLowerCase()
    );
    if (already) {
      setError("User is already a member of this workspace");
      return;
    }
    const alreadyInvited = pending.some(
      (item) => item.email.toLowerCase() === found.email.toLowerCase()
    );
    if (alreadyInvited) {
      setError("An invitation is already pending for this user");
      return;
    }
    setAddingId(found.user_id);
    const result = await inviteMember(activeWorkspaceId, found);
    setAddingId(null);
    if (result) {
      setError(result);
      return;
    }
    setInviteOpen(false);
    showToast("Invitation sent");
    const invites = await api.workspaceInvitations(Number(activeWorkspaceId));
    if (invites.ok && invites.data) setPending(invites.data);
  };

  const openMenu = useMemo(
    () => rows.find((member) => member.id === menuId) ?? null,
    [rows, menuId]
  );

  return (
    <div className="min-h-[240px] w-full min-w-0 overflow-visible rounded-3xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-gray-900 sm:text-xl">
            {activeWorkspace?.name ?? "Workspace"} Members
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Manage workspace members and permissions
          </p>
        </div>
        {isOwner ? (
          <button
            type="button"
            onClick={() => {
              setError("");
              setInviteOpen(true);
            }}
            className="flex h-11 min-h-11 w-full items-center justify-center rounded-full bg-blue-600 px-5 text-sm font-medium text-white transition hover:bg-blue-700 sm:w-auto"
          >
            <Plus className="mr-2 h-4 w-4" />
            Invite Member
          </button>
        ) : null}
      </div>

      {pendingTransfer ? (
        <div className="mx-6 mt-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-amber-900">
              Waiting for ownership transfer
            </p>
            <p className="mt-0.5 text-sm text-amber-800">
              {Number(currentUserId) === pendingTransfer.to_user_id
                ? "You have been asked to become the owner of this workspace."
                : `Waiting for ${pendingTransfer.to_full_name} to accept. You remain the owner until they accept or decline.`}
            </p>
            {Number(currentUserId) === pendingTransfer.to_user_id && (
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={transferBusy !== null}
                  onClick={async () => {
                    setTransferBusy("accept");
                    const err = await acceptOwnershipTransfer(
                      pendingTransfer.ownership_transfer_id
                    );
                    setTransferBusy(null);
                    if (err) { showToast(err, "error"); return; }
                    showToast("Ownership transferred successfully.");
                    loadPendingTransfer();
                  }}
                  className="rounded-full bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:opacity-50"
                >
                  {transferBusy === "accept" ? "Accepting..." : "Accept"}
                </button>
                <button
                  type="button"
                  disabled={transferBusy !== null}
                  onClick={async () => {
                    setTransferBusy("decline");
                    const err = await declineOwnershipTransfer(
                      pendingTransfer.ownership_transfer_id
                    );
                    setTransferBusy(null);
                    if (err) { showToast(err, "error"); return; }
                    showToast("Ownership transfer declined.");
                    loadPendingTransfer();
                  }}
                  className="rounded-full border border-gray-300 bg-white px-4 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  {transferBusy === "decline" ? "Declining..." : "Decline"}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}

      <div className={`w-full min-w-0 overflow-x-auto ${membersLoading ? "opacity-60" : ""}`}>
        <table className="w-full min-w-[640px] table-fixed">
          <colgroup>
            <col className="w-[46%]" />
            <col className="w-[18%]" />
            <col className="w-[18%]" />
            <col className="w-[18%]" />
          </colgroup>
          <thead>
            <tr className="border-b border-gray-100 text-sm text-gray-500">
              <th className="px-6 py-4 text-left font-medium">Member</th>
              <th className="px-6 py-4 text-left font-medium">Role</th>
              <th className="px-6 py-4 text-center font-medium">Status</th>
              <th className="px-6 py-4 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((member) => {
              const showMenuButton = isOwner;
              const isPendingNewOwner =
                pendingTransfer != null &&
                Number(member.userId ?? member.id) === pendingTransfer.to_user_id;
              return (
                <tr
                  key={member.id}
                  className="group border-b border-gray-100 transition hover:bg-slate-50"
                >
                  <td className="px-6 py-5 text-left">
                    <MemberIdentity member={member} />
                  </td>
                  <td className="px-6 py-5 text-left">
                    <div className="flex flex-wrap items-center gap-2">
                      <RoleBadge role={member.role} />
                      {isPendingNewOwner ? (
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700">
                          Pending owner
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-6 py-5 text-center">
                    <StatusBadge status="Active" />
                  </td>
                  <td className="relative z-20 px-6 py-5 text-right">
                    {showMenuButton ? (
                      <button
                        type="button"
                        ref={(node) => {
                          buttonRefs.current[member.id] = node;
                        }}
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          setMenuId((current) =>
                            current === member.id ? null : member.id
                          );
                        }}
                        className="relative z-20 rounded-lg p-2 transition hover:bg-gray-100"
                        aria-label="Member actions"
                      >
                        <MoreHorizontal size={18} />
                      </button>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {isOwner && pending.length > 0 ? (
        <div className="border-t border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-gray-900">Pending invitations</h3>
          <div className="mt-3 space-y-3">
            {pending.map((item) => (
              <div
                key={item.workspace_invitation_id}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <UserAvatar
                    profileLink={false}
                    userId={item.invited_user_id}
                    src={item.profile_image}
                    name={item.full_name}
                    email={item.email}
                    className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full text-xs font-semibold text-white"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">
                      {item.full_name}
                    </p>
                    <p className="truncate text-xs text-gray-500">{item.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-amber-600">Pending</span>
                  <button
                    type="button"
                    className="text-xs font-semibold text-gray-500 hover:text-red-600"
                    onClick={async () => {
                      const result = await api.cancelWorkspaceInvitation(
                        item.workspace_invitation_id
                      );
                      if (!result.ok) {
                        showToast(result.message || "Unable to cancel invitation.", "error");
                        return;
                      }
                      setPending((prev) =>
                        prev.filter(
                          (row) =>
                            row.workspace_invitation_id !==
                            item.workspace_invitation_id
                        )
                      );
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {menuId && openMenu && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={menuRef}
              className="fixed z-[100] w-44 rounded-xl border border-gray-200 bg-white p-1 shadow-lg"
              style={{ top: menuCoords.top, left: menuCoords.left }}
            >
              {openMenu.role !== "Owner" && !pendingTransfer ? (
                <button
                  type="button"
                  className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-gray-50"
                  onClick={() => {
                    setOwnerId(openMenu.id);
                    setMenuId(null);
                  }}
                >
                  Make Owner
                </button>
              ) : null}
              {openMenu.role !== "Owner" && pendingTransfer ? (
                <p className="px-3 py-2 text-xs text-amber-700">
                  Ownership transfer already pending.
                </p>
              ) : null}
              {openMenu.id !== currentUserId && openMenu.role !== "Owner" ? (
                <button
                  type="button"
                  className="w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                  onClick={() => {
                    setRemoveId(openMenu.id);
                    setMenuId(null);
                  }}
                >
                  Remove Member
                </button>
              ) : null}
              {openMenu.id === currentUserId && openMenu.role === "Owner" ? (
                <p className="px-3 py-2 text-xs text-gray-500">
                  Transfer ownership before leaving.
                </p>
              ) : null}
            </div>,
            document.body
          )
        : null}

      <Modal isOpen={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite Member">
        <div className="space-y-4">
          <MemberEmailSearch
            open={inviteOpen}
            onAdd={handleAdd}
            addingId={addingId}
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="button"
            onClick={() => setInviteOpen(false)}
            className="w-full rounded-full border py-2.5 text-sm font-semibold"
          >
            Cancel
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(removeId)}
        onClose={() => setRemoveId(null)}
        confirmLabel="Remove"
        onConfirm={() => {
          if (!removeId) return;
          void removeMember(removeId).then((message) => {
            if (message) {
              showToast(message, "error");
              return;
            }
            showToast("Member removed");
          });
        }}
        title="Remove member?"
        message={`Remove ${selectedRemove?.name ?? "this member"} from ${activeWorkspace?.name ?? "this workspace"}?`}
      />

      <ConfirmDialog
        isOpen={Boolean(ownerId)}
        onClose={() => setOwnerId(null)}
        confirmLabel="Transfer Ownership"
        confirmTone="primary"
        closeOnConfirm={false}
        onConfirm={() => {
          if (!ownerId) return;
          const transferringId = ownerId;
          void transferWorkspaceOwner(transferringId).then((message) => {
            if (message) {
              showToast(message, "error");
              return;
            }
            setOwnerId(null);
            setMenuId(null);
            loadPendingTransfer();
            window.dispatchEvent(new Event("mf-ownership-transfer-pending"));
            showToast("Ownership transfer request sent");
          });
        }}
        title="Transfer ownership?"
        message={`Ask ${selectedOwner?.name ?? "this member"} to become the owner of ${activeWorkspace?.name ?? "this workspace"}?\n\nYou remain the owner until they accept.`}
      />
    </div>
  );
}
