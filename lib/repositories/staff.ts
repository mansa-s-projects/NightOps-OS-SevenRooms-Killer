import type { WorkforceStaffMember, VenueKey } from "@/lib/types";
import { getWorkforceStaff } from "@/lib/demo-data";

// In-memory storage for demo mode (persists during session)
const demoStaffStorage: Record<VenueKey, WorkforceStaffMember[]> = {
  group: [],
  ora: [],
  avenue: [],
  tape: [],
};

// Initialize demo storage with seed data on first load
let initialized = false;

function initializeDemoStorage() {
  if (initialized) return;
  initialized = true;
  demoStaffStorage.ora = [...getWorkforceStaff("ora")];
  demoStaffStorage.avenue = [...getWorkforceStaff("avenue")];
  demoStaffStorage.tape = [...getWorkforceStaff("tape")];
}

export interface StaffCreateInput {
  name: string;
  email: string;
  phone: string;
  department: string;
  role: string;
  employmentType: WorkforceStaffMember["employmentType"];
  hireDate: string;
}

export interface StaffUpdateInput extends Partial<StaffCreateInput> {
  status?: WorkforceStaffMember["status"];
  assignedZone?: string | null;
}

export class StaffRepository {
  static async list(venue: VenueKey): Promise<WorkforceStaffMember[]> {
    initializeDemoStorage();
    if (venue === "group") {
      return [
        ...demoStaffStorage.ora,
        ...demoStaffStorage.avenue,
        ...demoStaffStorage.tape,
      ];
    }
    return demoStaffStorage[venue] || [];
  }

  static async getById(
    id: string,
    venue: VenueKey
  ): Promise<WorkforceStaffMember | null> {
    const staff = await this.list(venue);
    return staff.find((s) => s.id === id) || null;
  }

  static async create(
    input: StaffCreateInput,
    venue: VenueKey
  ): Promise<WorkforceStaffMember> {
    initializeDemoStorage();

    // Generate employee code
    const employeeCode = `EMP${venue.toUpperCase()}${Date.now().toString().slice(-6)}`;

    const newStaff: WorkforceStaffMember = {
      id: `staff_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      ...input,
      venue,
      employeeCode,
      shiftStart: "22:00",
      shiftEnd: "04:00",
      checkInTime: null,
      assignedZone: null,
      status: "scheduled",
      manager: "Operations Manager",
    };

    demoStaffStorage[venue].push(newStaff);
    return newStaff;
  }

  static async update(
    id: string,
    input: StaffUpdateInput,
    venue: VenueKey
  ): Promise<WorkforceStaffMember> {
    initializeDemoStorage();

    const staff = demoStaffStorage[venue];
    const index = staff.findIndex((s) => s.id === id);

    if (index === -1) {
      throw new Error(`Staff member with ID ${id} not found`);
    }

    const updated = { ...staff[index], ...input };
    staff[index] = updated;
    return updated;
  }

  static async delete(id: string, venue: VenueKey): Promise<void> {
    initializeDemoStorage();

    const staff = demoStaffStorage[venue];
    const index = staff.findIndex((s) => s.id === id);

    if (index === -1) {
      throw new Error(`Staff member with ID ${id} not found`);
    }

    staff.splice(index, 1);
  }

  static async search(
    query: string,
    venue: VenueKey
  ): Promise<WorkforceStaffMember[]> {
    const staff = await this.list(venue);
    const lowerQuery = query.toLowerCase();

    return staff.filter(
      (s) =>
        s.name.toLowerCase().includes(lowerQuery) ||
        s.email.toLowerCase().includes(lowerQuery) ||
        s.phone.includes(query) ||
        s.employeeCode.toLowerCase().includes(lowerQuery)
    );
  }

  static async listByDepartment(
    department: string,
    venue: VenueKey
  ): Promise<WorkforceStaffMember[]> {
    const staff = await this.list(venue);
    return staff.filter((s) => s.department === department);
  }

  static async listByRole(
    role: string,
    venue: VenueKey
  ): Promise<WorkforceStaffMember[]> {
    const staff = await this.list(venue);
    return staff.filter((s) => s.role === role);
  }

  static async getStaffStats(venue: VenueKey) {
    const staff = await this.list(venue);
    return {
      total: staff.length,
      checkedIn: staff.filter((s) => s.status !== "absent" && s.status !== "late").length,
      onFloor: staff.filter((s) => s.status === "on_floor" || s.status === "checked_in").length,
      late: staff.filter((s) => s.status === "late").length,
      absent: staff.filter((s) => s.status === "absent").length,
      onBreak: staff.filter((s) => s.status === "on_break").length,
    };
  }
}
