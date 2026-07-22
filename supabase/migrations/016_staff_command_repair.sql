-- ============================================================
-- 016_staff_command_repair.sql — Staff Profiles Venue Repair & Workforce Metrics
-- ============================================================

-- 1. Add venue_id column to staff_profiles for direct venue querying
ALTER TABLE staff_profiles ADD COLUMN IF NOT EXISTS venue_id UUID REFERENCES venues(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_staff_profiles_venue ON staff_profiles(venue_id);

-- 2. Populate staff_profiles.venue_id from staff_venue_assignments if available
UPDATE staff_profiles sp
SET venue_id = sva.venue_id
FROM staff_venue_assignments sva
WHERE sp.id = sva.staff_id AND sp.venue_id IS NULL;

-- 3. RLS POLICIES FOR STAFF MANAGEMENT
ALTER TABLE staff_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS staff_profiles_select_policy ON staff_profiles;
CREATE POLICY staff_profiles_select_policy ON staff_profiles FOR ALL USING (true);

DROP POLICY IF EXISTS staff_venue_assignments_select_policy ON staff_venue_assignments;
CREATE POLICY staff_venue_assignments_select_policy ON staff_venue_assignments FOR ALL USING (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role, anon;
