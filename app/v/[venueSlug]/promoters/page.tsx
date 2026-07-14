"use client";

import { useMemo, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { CommandMetric } from "@/components/command/NightSessionStrip";
import { venues, promotersData } from "@/lib/demo-data";
import type { VenueKey } from "@/lib/types";

const money = (n: number) => `AED ${new Intl.NumberFormat("en-US").format(n)}`;
const percent = (n: number) => `${n.toFixed(1)}%`;

export default function PromotersPage() {
  const params = useParams();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // Map slug to venue key
  const venueMap: Record<string, VenueKey> = {
    ora: "ora",
    avenue: "avenue",
    tape: "tape",
  };
  const venueKey = venueMap[venueSlug] || "ora";
  const current = venues[venueKey];

  const [query, setQuery] = useState("");
  const [drawer, setDrawer] = useState<string | null>(null);
  const [toast, setToast] = useState("");

  // Filter promoters by venue
  const filteredPromoters = useMemo(() => {
    return promotersData
      .filter((p) => p.venue === venueKey)
      .filter(
        (p) =>
          `${p.name} ${p.email} ${p.phone}`
            .toLowerCase()
            .includes(query.toLowerCase())
      )
      .sort((a, b) => b.revenue - a.revenue);
  }, [venueKey, query]);

  // Calculate metrics
  const metrics = useMemo(() => {
    const stats = filteredPromoters.reduce(
      (acc, p) => ({
        totalGuests: acc.totalGuests + p.guestListCount,
        totalArrived: acc.totalArrived + p.arrived,
        totalTables: acc.totalTables + p.tables,
        totalRevenue: acc.totalRevenue + p.revenue,
        totalCommission: acc.totalCommission + p.commission,
        avgSpend:
          acc.totalGuests > 0
            ? (acc.totalRevenue + p.revenue) / (acc.totalGuests + p.guestListCount)
            : 0,
      }),
      {
        totalGuests: 0,
        totalArrived: 0,
        totalTables: 0,
        totalRevenue: 0,
        totalCommission: 0,
        avgSpend: 0,
      }
    );

    return {
      guestListSubmissions: stats.totalGuests,
      arrived: stats.totalArrived,
      conversionRate:
        stats.totalGuests > 0
          ? ((stats.totalArrived / stats.totalGuests) * 100)
          : 0,
      tables: stats.totalTables,
      revenue: stats.totalRevenue,
      avgSpend: stats.avgSpend,
      commissionDue: stats.totalCommission,
      noShowRate:
        stats.totalGuests > 0
          ? (((stats.totalGuests - stats.totalArrived) / stats.totalGuests) * 100)
          : 0,
    };
  }, [filteredPromoters]);

  const act = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  }, []);

  const handleCreatePromoter = () => {
    act("Create promoter form opened");
    setDrawer("create-promoter");
  };

  const handlePromoterClick = (promoterId: string) => {
    setDrawer(promoterId);
  };

  return (
    <main className="app-shell" style={{ "--accent": current.accent } as React.CSSProperties}>
      <CommandSidebar
        venue={venueKey}
        onVenueChange={() => {}} // Venue is fixed in this view
        active="promoters"
        onNavChange={() => {}} // Navigation is disabled
      />

      <section className="workspace">
        <CommandHeader
          title="Promoters"
          subtitle={`${current.name.toUpperCase()} · PROMOTER MANAGEMENT`}
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => act("Alerts panel opened")}
          onQuickActionClick={handleCreatePromoter}
        />

        <div className="page promoters-page">
          {/* Metrics Grid */}
          <div className="metric-grid">
            <CommandMetric
              label="GUEST LIST SUBMISSIONS"
              value={String(metrics.guestListSubmissions)}
              subtitle={`${metrics.arrived} arrived`}
              trend="up"
            />
            <CommandMetric
              label="CONVERSION RATE"
              value={percent(metrics.conversionRate)}
              subtitle={`${metrics.arrived} of ${metrics.guestListSubmissions}`}
              trend={metrics.conversionRate > 65 ? "up" : "warn"}
            />
            <CommandMetric
              label="NO-SHOW RATE"
              value={percent(metrics.noShowRate)}
              subtitle={`${filteredPromoters.length} promoters tracked`}
              trend={metrics.noShowRate < 35 ? "up" : "warn"}
            />
            <CommandMetric
              label="TOTAL REVENUE"
              value={money(metrics.revenue)}
              subtitle={`${metrics.tables} tables`}
              trend="up"
            />
            <CommandMetric
              label="AVERAGE SPEND"
              value={money(metrics.avgSpend)}
              subtitle="Per guest"
              trend="up"
            />
            <CommandMetric
              label="COMMISSION DUE"
              value={money(metrics.commissionDue)}
              subtitle="Payable this month"
              trend="up"
            />
          </div>

          {/* Promoters Table */}
          <div className="table-container">
            <table className="promoters-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Name</th>
                  <th>Venues</th>
                  <th>Guest List</th>
                  <th>Arrived</th>
                  <th>Tables</th>
                  <th>Revenue</th>
                  <th>Conversion</th>
                  <th>Commission</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredPromoters.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="empty-state">
                      No promoters found
                    </td>
                  </tr>
                ) : (
                  filteredPromoters.map((promoter, index) => (
                    <tr
                      key={promoter.id}
                      onClick={() => handlePromoterClick(promoter.id)}
                      className="promoter-row clickable"
                    >
                      <td className="rank">#{index + 1}</td>
                      <td className="name">
                        <strong>{promoter.name}</strong>
                        <small>{promoter.email}</small>
                      </td>
                      <td className="venues">
                        <span className="venue-badge">{current.short}</span>
                      </td>
                      <td className="number">{promoter.guestListCount}</td>
                      <td className="number">{promoter.arrived}</td>
                      <td className="number">{promoter.tables}</td>
                      <td className="money">{money(promoter.revenue)}</td>
                      <td className="percentage">
                        <span className={promoter.conversionRate > 65 ? "good" : "warn"}>
                          {percent(promoter.conversionRate)}
                        </span>
                      </td>
                      <td className="money">{money(promoter.commission)}</td>
                      <td className="status">
                        <span className={`status-badge ${promoter.status.toLowerCase()}`}>
                          {promoter.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {filteredPromoters.length === 0 && query && (
            <div className="empty">
              <h3>No results</h3>
              <p>Try adjusting your search criteria</p>
            </div>
          )}
        </div>

        {/* Detail Drawer */}
        {drawer && (
          <PromoterDetailDrawer
            promoterId={drawer}
            onClose={() => setDrawer(null)}
            act={act}
            promoters={promotersData}
            venue={venueKey}
          />
        )}

        {/* Toast */}
        {toast && <div className="toast">✓ {toast}</div>}
      </section>
    </main>
  );
}

interface PromoterDetailDrawerProps {
  promoterId: string;
  onClose: () => void;
  act: (msg: string) => void;
  promoters: typeof promotersData;
  venue: VenueKey;
}

function PromoterDetailDrawer({
  promoterId,
  onClose,
  act,
  promoters,
  venue,
}: PromoterDetailDrawerProps) {
  const promoter = promoterId === "create-promoter" 
    ? null 
    : promoters.find((p) => p.id === promoterId);

  if (!promoter && promoterId !== "create-promoter") {
    return null;
  }

  const isCreating = promoterId === "create-promoter";

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer promoter-drawer" onClick={(e) => e.stopPropagation()}>
        {/* Drawer Header */}
        <div className="drawer-head">
          <div>
            <span className="eyebrow">
              {isCreating ? "NEW PROMOTER" : "PROMOTER PROFILE"}
            </span>
            <h2>{isCreating ? "Create Promoter" : promoter?.name}</h2>
          </div>
          <button onClick={onClose}>×</button>
        </div>

        {/* Drawer Body */}
        <div className="drawer-body">
          {isCreating ? (
            <CreatePromoterForm venue={venue} onSubmit={act} />
          ) : promoter ? (
            <PromoterDetails promoter={promoter} onAction={act} />
          ) : null}
        </div>
      </aside>
    </div>
  );
}

function CreatePromoterForm({
  venue,
  onSubmit,
}: {
  venue: VenueKey;
  onSubmit: (msg: string) => void;
}) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    instagram: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(`Promoter "${formData.name}" created successfully`);
    setFormData({ name: "", email: "", phone: "", instagram: "" });
  };

  return (
    <form onSubmit={handleSubmit} className="form">
      <div className="form-section">
        <label>
          <span>Promoter Name *</span>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Full name"
            required
          />
        </label>
        <label>
          <span>Email *</span>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="email@example.com"
            required
          />
        </label>
        <label>
          <span>Phone *</span>
          <input
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            placeholder="+971 50 xxx xxxx"
            required
          />
        </label>
        <label>
          <span>Instagram Handle</span>
          <input
            type="text"
            name="instagram"
            value={formData.instagram}
            onChange={handleChange}
            placeholder="@username"
          />
        </label>
      </div>

      <div className="form-section">
        <h4>Venue Assignment</h4>
        <label className="checkbox">
          <input type="checkbox" defaultChecked />
          Assign to this venue
        </label>
        <label className="checkbox">
          <input type="checkbox" />
          Generate tracking link
        </label>
        <label className="checkbox">
          <input type="checkbox" />
          Generate QR code
        </label>
      </div>

      <div className="form-actions">
        <button type="submit" className="primary">
          Create Promoter
        </button>
      </div>
    </form>
  );
}

function PromoterDetails({
  promoter,
  onAction,
}: {
  promoter: (typeof promotersData)[0];
  onAction: (msg: string) => void;
}) {
  return (
    <div className="promoter-details">
      {/* Contact Section */}
      <section className="detail-section">
        <h4>Contact Information</h4>
        <div className="info-group">
          <div className="info-row">
            <span className="label">Email</span>
            <span className="value">{promoter.email}</span>
          </div>
          <div className="info-row">
            <span className="label">Phone</span>
            <span className="value">{promoter.phone}</span>
          </div>
          <div className="info-row">
            <span className="label">Instagram</span>
            <span className="value">{promoter.instagram || "N/A"}</span>
          </div>
        </div>
      </section>

      {/* Venue Assignments */}
      <section className="detail-section">
        <h4>Venue Assignments</h4>
        <div className="assignments">
          <div className="assignment-item">
            <div>
              <strong>Venue Assignment</strong>
              <small>Active</small>
            </div>
            <button
              className="small"
              onClick={() => onAction("Assignment updated")}
            >
              Edit
            </button>
          </div>
          <button
            className="secondary small"
            onClick={() => onAction("New venue assigned")}
          >
            + Add Venue
          </button>
        </div>
      </section>

      {/* Tracking Links & QR Code */}
      <section className="detail-section">
        <h4>Tracking Tools</h4>
        <div className="tracking">
          <div className="tracking-item">
            <span className="label">Tracking Link</span>
            <input
              type="text"
              value={`nightops.app/promo/${promoter.id}`}
              readOnly
            />
            <button
              className="small"
              onClick={() => {
                navigator.clipboard.writeText(`nightops.app/promo/${promoter.id}`);
                onAction("Tracking link copied");
              }}
            >
              Copy
            </button>
          </div>
          <div className="tracking-item">
            <span className="label">QR Code</span>
            <div className="qr-placeholder">
              <div className="qr-box">█ QR CODE</div>
            </div>
            <button
              className="small"
              onClick={() => onAction("QR code downloaded")}
            >
              Download
            </button>
          </div>
        </div>
      </section>

      {/* Guest List Form Link */}
      <section className="detail-section">
        <h4>Guest List Management</h4>
        <div className="form-link">
          <div>
            <strong>Submission Form</strong>
            <small>Share form link with promoter</small>
          </div>
          <button
            className="small primary"
            onClick={() => onAction("Guest list form link sent")}
          >
            Send Form
          </button>
        </div>
      </section>

      {/* Reservations & Revenue */}
      <section className="detail-section">
        <h4>Reservations & Revenue</h4>
        <div className="stats-group">
          <div className="stat">
            <span className="label">Total Revenue</span>
            <span className="value large">{money(promoter.revenue)}</span>
          </div>
          <div className="stat">
            <span className="label">Tables Booked</span>
            <span className="value large">{promoter.tables}</span>
          </div>
          <div className="stat">
            <span className="label">Guest Arrivals</span>
            <span className="value large">{promoter.arrived}/{promoter.guestListCount}</span>
          </div>
          <div className="stat">
            <span className="label">Conversion Rate</span>
            <span className="value large">{percent(promoter.conversionRate)}</span>
          </div>
        </div>
      </section>

      {/* Commission Tracking */}
      <section className="detail-section">
        <h4>Commission Tracking</h4>
        <div className="commission-details">
          <div className="commission-row">
            <span className="label">Monthly Revenue</span>
            <span className="value">{money(promoter.revenue)}</span>
          </div>
          <div className="commission-row">
            <span className="label">Commission Rate</span>
            <span className="value">8%</span>
          </div>
          <div className="commission-row">
            <span className="label">Commission Due</span>
            <span className="value highlight">{money(promoter.commission)}</span>
          </div>
          <div className="commission-row">
            <span className="label">Status</span>
            <span className={`status-badge ${promoter.status.toLowerCase()}`}>
              {promoter.status}
            </span>
          </div>
        </div>
      </section>

      {/* History & Activity */}
      <section className="detail-section">
        <h4>Recent Activity</h4>
        <div className="activity-log">
          <div className="activity-item">
            <span className="time">Today, 2:34 PM</span>
            <span className="action">Guest list submitted: 12 guests</span>
          </div>
          <div className="activity-item">
            <span className="time">Today, 11:22 AM</span>
            <span className="action">3 guests arrived from list</span>
          </div>
          <div className="activity-item">
            <span className="time">Yesterday, 9:45 PM</span>
            <span className="action">Table booking confirmed</span>
          </div>
          <div className="activity-item">
            <span className="time">2 days ago</span>
            <span className="action">Commission payment processed</span>
          </div>
        </div>
      </section>

      <div className="drawer-actions">
        <button
          className="secondary"
          onClick={() => onAction("Promoter suspended")}
        >
          Suspend Promoter
        </button>
        <button
          className="danger"
          onClick={() => onAction("Promoter removed")}
        >
          Remove Promoter
        </button>
      </div>
    </div>
  );
}
