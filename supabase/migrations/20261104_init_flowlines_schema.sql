-- FLOW LINES - Supply Solutions & Logistics Services
-- PostgreSQL & Supabase Database Migration
-- Version: 20261104_init_flowlines_schema.sql

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES & ROLES
CREATE TYPE user_role AS ENUM ('admin', 'staff');

CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role user_role NOT NULL DEFAULT 'staff',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. SERVICES CATALOG (12 Official Approved Categories)
CREATE TABLE IF NOT EXISTS services (
    id TEXT PRIMARY KEY, -- e.g. solar_energy, air_conditioning_refrigeration
    title_en TEXT NOT NULL,
    title_ar TEXT NOT NULL,
    overview_en TEXT NOT NULL,
    overview_ar TEXT NOT NULL,
    scope_en TEXT NOT NULL,
    scope_ar TEXT NOT NULL,
    examples_en JSONB NOT NULL DEFAULT '[]'::jsonb,
    examples_ar JSONB NOT NULL DEFAULT '[]'::jsonb,
    use_cases_en JSONB NOT NULL DEFAULT '[]'::jsonb,
    use_cases_ar JSONB NOT NULL DEFAULT '[]'::jsonb,
    category_group TEXT NOT NULL, -- 'energy', 'technical', 'supplies', 'logistics'
    display_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. CUSTOMERS & ORGANIZATIONS
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_name TEXT,
    organization_type TEXT NOT NULL DEFAULT 'commercial', -- 'humanitarian', 'ngo', 'procurement', 'government', 'commercial', 'individual'
    contact_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    country TEXT,
    city TEXT,
    address TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);

-- 4. CENTRAL PROCUREMENT REQUESTS
CREATE TYPE request_status_enum AS ENUM (
    'New',
    'Under Review',
    'Awaiting Information',
    'Quotation Preparation',
    'Quotation Sent',
    'Approved',
    'In Progress',
    'Completed',
    'Cancelled',
    'Rejected'
);

CREATE TABLE IF NOT EXISTS requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reference_number TEXT UNIQUE NOT NULL, -- e.g. FL-REQ-202611-1234
    customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    organization TEXT,
    service_id TEXT NOT NULL REFERENCES services(id),
    requirements TEXT NOT NULL,
    country TEXT,
    city TEXT,
    delivery_location TEXT,
    quantity NUMERIC,
    unit_of_measurement TEXT,
    required_delivery_date DATE,
    estimated_budget NUMERIC,
    additional_instructions TEXT,
    status request_status_enum NOT NULL DEFAULT 'New',
    assigned_to UUID REFERENCES profiles(id) ON DELETE SET NULL,
    internal_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_requests_reference ON requests(reference_number);
CREATE INDEX IF NOT EXISTS idx_requests_status ON requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_service ON requests(service_id);
CREATE INDEX IF NOT EXISTS idx_requests_created_at ON requests(created_at DESC);

-- 5. REQUEST ATTACHMENTS
CREATE TABLE IF NOT EXISTS request_attachments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id UUID NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    file_type TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_request_attachments_request ON request_attachments(request_id);

-- 6. REQUEST ACTIVITY AUDIT TRAIL
CREATE TABLE IF NOT EXISTS request_activity (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id UUID NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    actor_name TEXT NOT NULL,
    action TEXT NOT NULL,
    previous_status TEXT,
    new_status TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_request_activity_request ON request_activity(request_id);

-- 7. SUPPLIERS
CREATE TYPE supplier_status_enum AS ENUM ('Pending Review', 'Under Assessment', 'Approved', 'Suspended', 'Rejected');

CREATE TABLE IF NOT EXISTS suppliers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reference_number TEXT UNIQUE NOT NULL, -- e.g. FL-SUP-202611-5678
    company_name TEXT NOT NULL,
    contact_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    country TEXT NOT NULL,
    city TEXT NOT NULL,
    website TEXT,
    business_categories TEXT[] NOT NULL DEFAULT '{}',
    capabilities_summary TEXT NOT NULL,
    status supplier_status_enum NOT NULL DEFAULT 'Pending Review',
    reviewed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    review_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_suppliers_status ON suppliers(status);

-- 8. SUPPLIER DOCUMENTS
CREATE TABLE IF NOT EXISTS supplier_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
    document_title TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    storage_path TEXT NOT NULL,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. QUOTATIONS
CREATE TYPE quotation_status_enum AS ENUM ('Draft', 'Sent', 'Approved', 'Rejected', 'Expired');

CREATE TABLE IF NOT EXISTS quotations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    quote_number TEXT UNIQUE NOT NULL, -- e.g. FL-QT-202611-3412
    request_id UUID REFERENCES requests(id) ON DELETE SET NULL,
    customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    recipient_name TEXT NOT NULL,
    recipient_email TEXT NOT NULL,
    recipient_company TEXT,
    currency TEXT NOT NULL DEFAULT 'USD',
    tax_rate_percent NUMERIC NOT NULL DEFAULT 0,
    shipping_cost NUMERIC NOT NULL DEFAULT 0,
    subtotal NUMERIC NOT NULL DEFAULT 0,
    discount_amount NUMERIC NOT NULL DEFAULT 0,
    tax_amount NUMERIC NOT NULL DEFAULT 0,
    grand_total NUMERIC NOT NULL DEFAULT 0,
    valid_until DATE NOT NULL,
    terms_and_conditions TEXT,
    payment_terms TEXT,
    status quotation_status_enum NOT NULL DEFAULT 'Draft',
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_quotations_request ON quotations(request_id);

-- 10. QUOTATION ITEMS
CREATE TABLE IF NOT EXISTS quotation_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    quotation_id UUID NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    quantity NUMERIC NOT NULL DEFAULT 1,
    unit TEXT NOT NULL DEFAULT 'Units',
    unit_price NUMERIC NOT NULL DEFAULT 0,
    discount_percent NUMERIC NOT NULL DEFAULT 0,
    line_total NUMERIC NOT NULL DEFAULT 0,
    display_order INT NOT NULL DEFAULT 0
);

-- 11. INVOICES
CREATE TYPE invoice_status_enum AS ENUM ('Draft', 'Issued', 'Paid', 'Partially Paid', 'Overdue', 'Cancelled');

CREATE TABLE IF NOT EXISTS invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_number TEXT UNIQUE NOT NULL, -- e.g. FL-INV-202611-9012
    quotation_id UUID REFERENCES quotations(id) ON DELETE SET NULL,
    customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    recipient_name TEXT NOT NULL,
    recipient_email TEXT NOT NULL,
    recipient_company TEXT,
    currency TEXT NOT NULL DEFAULT 'USD',
    subtotal NUMERIC NOT NULL DEFAULT 0,
    tax_amount NUMERIC NOT NULL DEFAULT 0,
    shipping_cost NUMERIC NOT NULL DEFAULT 0,
    grand_total NUMERIC NOT NULL DEFAULT 0,
    amount_paid NUMERIC NOT NULL DEFAULT 0,
    issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    status invoice_status_enum NOT NULL DEFAULT 'Issued',
    payment_reference TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. INVOICE ITEMS
CREATE TABLE IF NOT EXISTS invoice_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    quantity NUMERIC NOT NULL DEFAULT 1,
    unit TEXT NOT NULL DEFAULT 'Units',
    unit_price NUMERIC NOT NULL DEFAULT 0,
    line_total NUMERIC NOT NULL DEFAULT 0
);

-- 13. WEBSITE CONTENT (CMS)
CREATE TABLE IF NOT EXISTS website_content (
    section_key TEXT PRIMARY KEY,
    content_en JSONB NOT NULL DEFAULT '{}'::jsonb,
    content_ar JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_by UUID REFERENCES profiles(id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 14. COMPANY SETTINGS
CREATE TABLE IF NOT EXISTS company_settings (
    id INT PRIMARY KEY DEFAULT 1,
    company_name TEXT NOT NULL DEFAULT 'FLOW LINES',
    tagline_en TEXT NOT NULL DEFAULT 'Reliable Supply. Connected Logistics. Practical Solutions.',
    tagline_ar TEXT NOT NULL DEFAULT 'إمداد موثوق. لوجستيات متصلة. حلول عملية.',
    contact_email TEXT NOT NULL DEFAULT 'info@flowlines.pro',
    procurement_email TEXT NOT NULL DEFAULT 'procurement@flowlines.pro',
    phone TEXT NOT NULL DEFAULT '+971 4 000 0000',
    headquarters_country TEXT NOT NULL DEFAULT 'United Arab Emirates',
    headquarters_city TEXT NOT NULL DEFAULT 'Dubai',
    max_attachment_size_mb INT NOT NULL DEFAULT 15,
    email_delivery_enabled BOOLEAN NOT NULL DEFAULT false,
    email_provider_configured BOOLEAN NOT NULL DEFAULT false,
    email_provider_type TEXT NOT NULL DEFAULT 'none',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT single_row_check CHECK (id = 1)
);

-- ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE request_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE request_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE supplier_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE website_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_settings ENABLE ROW LEVEL SECURITY;

-- Public can read active services
CREATE POLICY "Public read active services" ON services FOR SELECT USING (is_active = true);

-- Public can read website content and company settings
CREATE POLICY "Public read website content" ON website_content FOR SELECT USING (true);
CREATE POLICY "Public read company settings" ON company_settings FOR SELECT USING (true);

-- Public can insert procurement requests and attachments
CREATE POLICY "Public insert requests" ON requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Public insert attachments" ON request_attachments FOR INSERT WITH CHECK (true);

-- Public can register as suppliers
CREATE POLICY "Public insert suppliers" ON suppliers FOR INSERT WITH CHECK (true);
CREATE POLICY "Public insert supplier documents" ON supplier_documents FOR INSERT WITH CHECK (true);

-- Authenticated staff and admins can view and manage all operational tables
CREATE POLICY "Staff manage requests" ON requests FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff manage attachments" ON request_attachments FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff manage activity" ON request_activity FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff manage suppliers" ON suppliers FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff manage customers" ON customers FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff manage quotations" ON quotations FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff manage quotation items" ON quotation_items FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff manage invoices" ON invoices FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff manage invoice items" ON invoice_items FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff manage content" ON website_content FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff manage settings" ON company_settings FOR ALL TO authenticated USING (true);
