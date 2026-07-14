"use client";

import { useState } from "react";
import { workforceDepartments, staffRoles } from "@/lib/demo-data";
import type { WorkforceStaffMember, VenueKey } from "@/lib/types";
import type { StaffCreateInput, StaffUpdateInput } from "@/lib/repositories/staff";

interface AddStaffModalProps {
  venue: VenueKey;
  isOpen: boolean;
  onClose: () => void;
  onSave: (input: StaffCreateInput | (StaffUpdateInput & { id: string })) => Promise<void>;
  initialData?: WorkforceStaffMember;
  isEditing?: boolean;
}

const EMPLOYMENT_TYPES = ["full_time", "part_time", "temporary", "contractor", "performer"] as const;

export function AddStaffModal({
  venue,
  isOpen,
  onClose,
  onSave,
  initialData,
  isEditing = false,
}: AddStaffModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState<
    StaffCreateInput & { id?: string }
  >({
    name: initialData?.name || "",
    email: initialData?.email || "",
    phone: initialData?.phone || "",
    department: initialData?.department || "",
    role: initialData?.role || "",
    employmentType: initialData?.employmentType || "full_time",
    hireDate: initialData?.hireDate || new Date().toISOString().split("T")[0],
    id: initialData?.id,
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Validation
      if (!formData.name.trim()) throw new Error("Name is required");
      if (!formData.email.trim()) throw new Error("Email is required");
      if (!formData.phone.trim()) throw new Error("Phone is required");
      if (!formData.department) throw new Error("Department is required");
      if (!formData.role) throw new Error("Role is required");

      const input = isEditing && formData.id
        ? { ...formData, id: formData.id }
        : formData;

      await onSave(input);
      setFormData({
        name: "",
        email: "",
        phone: "",
        department: "",
        role: "",
        employmentType: "full_time",
        hireDate: new Date().toISOString().split("T")[0],
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const deptRoles = staffRoles.filter(
    (r) => r.department === formData.department
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-6 border-b border-[#333]">
          <div>
            <h2 className="text-xl font-bold text-white">
              {isEditing ? "Edit Staff Member" : "Add New Staff Member"}
            </h2>
            <p className="text-sm text-gray-400 mt-1">
              {venue.toUpperCase()} • {isEditing ? "Update profile" : "Create new employee record"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-2xl"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider">
                First Name
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Legal first name"
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white placeholder-gray-600 focus:outline-none focus:border-[#d4a94d]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider">
                Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="email@example.com"
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white placeholder-gray-600 focus:outline-none focus:border-[#d4a94d]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider">
                Phone
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+971 50 123 4567"
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white placeholder-gray-600 focus:outline-none focus:border-[#d4a94d]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider">
                Hire Date
              </label>
              <input
                type="date"
                name="hireDate"
                value={formData.hireDate}
                onChange={handleChange}
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white focus:outline-none focus:border-[#d4a94d]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider">
                Department
              </label>
              <select
                name="department"
                value={formData.department}
                onChange={handleChange}
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white focus:outline-none focus:border-[#d4a94d]"
              >
                <option value="">Select Department</option>
                {workforceDepartments.map((dept) => (
                  <option key={dept.id} value={dept.name}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider">
                Role
              </label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                disabled={!formData.department}
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white focus:outline-none focus:border-[#d4a94d] disabled:opacity-50"
              >
                <option value="">
                  {formData.department
                    ? "Select Role"
                    : "Select Department First"}
                </option>
                {deptRoles.map((role) => (
                  <option key={role.id} value={role.title}>
                    {role.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider">
              Employment Type
            </label>
            <select
              name="employmentType"
              value={formData.employmentType}
              onChange={handleChange}
              className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white focus:outline-none focus:border-[#d4a94d]"
            >
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type.replace("_", " ").charAt(0).toUpperCase() +
                    type.replace("_", " ").slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-3 justify-end p-6 border-t border-[#333] bg-[#0f0f0f]">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-sm text-gray-300 hover:text-white disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-6 py-2 text-sm rounded bg-[#d4a94d] text-black font-medium hover:bg-[#e4b95d] disabled:opacity-50 uppercase tracking-wider"
          >
            {loading
              ? "Saving..."
              : isEditing
                ? "Update Staff"
                : "Create Staff"}
          </button>
        </div>
      </div>
    </div>
  );
}
