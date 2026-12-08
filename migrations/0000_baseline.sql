--
-- PostgreSQL database dump
--

\restrict InVpAf3hc0VotWgF82dXB9LC3QuibBKjPknWVLarDlAMBwge46cyCfJnOn7Ctrl

-- Dumped from database version 18.7 (3190d2f)
-- Dumped by pg_dump version 18.7

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA public;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: affiliate_connections; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.affiliate_connections (
    owner_id text NOT NULL,
    platform text NOT NULL,
    data text NOT NULL
);


--
-- Name: affiliate_sales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.affiliate_sales (
    id text NOT NULL,
    owner_id text NOT NULL,
    platform text NOT NULL,
    reference text NOT NULL,
    data text NOT NULL
);


--
-- Name: clicks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.clicks (
    id bigint NOT NULL,
    publication_id text NOT NULL,
    occurred_at text NOT NULL
);


--
-- Name: clicks_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.clicks_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: clicks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.clicks_id_seq OWNED BY public.clicks.id;


--
-- Name: groups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.groups (
    id text NOT NULL,
    owner_id text NOT NULL,
    data text NOT NULL
);


--
-- Name: login_attempts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.login_attempts (
    id bigint NOT NULL,
    workspace_id text NOT NULL,
    ip_hash text NOT NULL,
    occurred_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: login_attempts_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.login_attempts_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: login_attempts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.login_attempts_id_seq OWNED BY public.login_attempts.id;


--
-- Name: offers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.offers (
    id text NOT NULL,
    owner_id text NOT NULL,
    data text NOT NULL
);


--
-- Name: owner_access; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.owner_access (
    id text NOT NULL,
    password_hash text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: publications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.publications (
    id text NOT NULL,
    owner_id text NOT NULL,
    offer_id text NOT NULL,
    group_id text NOT NULL,
    code text NOT NULL,
    status text NOT NULL,
    created_at text NOT NULL,
    published_at text
);


--
-- Name: sales_api_keys; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sales_api_keys (
    owner_id text NOT NULL,
    key_hash text NOT NULL,
    created_at text NOT NULL,
    last_used_at text
);


--
-- Name: sales_imports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sales_imports (
    id text NOT NULL,
    owner_id text NOT NULL,
    source text NOT NULL,
    count integer NOT NULL,
    created_at text NOT NULL
);


--
-- Name: settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.settings (
    owner_id text NOT NULL,
    platforms text NOT NULL
);


--
-- Name: whatsapp_automation; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.whatsapp_automation (
    owner_id text NOT NULL,
    started_at timestamp with time zone NOT NULL
);


--
-- Name: whatsapp_schedule; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.whatsapp_schedule (
    publication_id text NOT NULL,
    owner_id text NOT NULL,
    chat_id text NOT NULL,
    scheduled_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    status text NOT NULL,
    automatic boolean DEFAULT false NOT NULL,
    message_link text,
    CONSTRAINT whatsapp_schedule_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'sending'::text, 'sent'::text, 'cancelled'::text, 'failed'::text, 'review'::text])))
);


--
-- Name: clicks id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clicks ALTER COLUMN id SET DEFAULT nextval('public.clicks_id_seq'::regclass);


--
-- Name: login_attempts id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.login_attempts ALTER COLUMN id SET DEFAULT nextval('public.login_attempts_id_seq'::regclass);


--
-- Name: affiliate_connections affiliate_connections_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.affiliate_connections
    ADD CONSTRAINT affiliate_connections_pkey PRIMARY KEY (owner_id, platform);


--
-- Name: affiliate_sales affiliate_sales_owner_id_platform_reference_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.affiliate_sales
    ADD CONSTRAINT affiliate_sales_owner_id_platform_reference_key UNIQUE (owner_id, platform, reference);


--
-- Name: affiliate_sales affiliate_sales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.affiliate_sales
    ADD CONSTRAINT affiliate_sales_pkey PRIMARY KEY (id);


--
-- Name: clicks clicks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clicks
    ADD CONSTRAINT clicks_pkey PRIMARY KEY (id);


--
-- Name: groups groups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.groups
    ADD CONSTRAINT groups_pkey PRIMARY KEY (id);


--
-- Name: login_attempts login_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.login_attempts
    ADD CONSTRAINT login_attempts_pkey PRIMARY KEY (id);


--
-- Name: offers offers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.offers
    ADD CONSTRAINT offers_pkey PRIMARY KEY (id);


--
-- Name: owner_access owner_access_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.owner_access
    ADD CONSTRAINT owner_access_pkey PRIMARY KEY (id);


--
-- Name: publications publications_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.publications
    ADD CONSTRAINT publications_code_key UNIQUE (code);


--
-- Name: publications publications_offer_id_group_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.publications
    ADD CONSTRAINT publications_offer_id_group_id_key UNIQUE (offer_id, group_id);


--
-- Name: publications publications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.publications
    ADD CONSTRAINT publications_pkey PRIMARY KEY (id);


--
-- Name: sales_api_keys sales_api_keys_key_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sales_api_keys
    ADD CONSTRAINT sales_api_keys_key_hash_key UNIQUE (key_hash);


--
-- Name: sales_api_keys sales_api_keys_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sales_api_keys
    ADD CONSTRAINT sales_api_keys_pkey PRIMARY KEY (owner_id);


--
-- Name: sales_imports sales_imports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sales_imports
    ADD CONSTRAINT sales_imports_pkey PRIMARY KEY (id);


--
-- Name: settings settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.settings
    ADD CONSTRAINT settings_pkey PRIMARY KEY (owner_id);


--
-- Name: whatsapp_automation whatsapp_automation_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_automation
    ADD CONSTRAINT whatsapp_automation_pkey PRIMARY KEY (owner_id);


--
-- Name: whatsapp_schedule whatsapp_schedule_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_schedule
    ADD CONSTRAINT whatsapp_schedule_pkey PRIMARY KEY (publication_id);


--
-- Name: affiliate_sales_owner_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX affiliate_sales_owner_idx ON public.affiliate_sales USING btree (owner_id);


--
-- Name: click_publication_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX click_publication_date_idx ON public.clicks USING btree (publication_id, occurred_at);


--
-- Name: group_owner_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX group_owner_idx ON public.groups USING btree (owner_id);


--
-- Name: login_attempts_key_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX login_attempts_key_idx ON public.login_attempts USING btree (workspace_id, ip_hash, occurred_at);


--
-- Name: offer_owner_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX offer_owner_idx ON public.offers USING btree (owner_id);


--
-- Name: publication_owner_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX publication_owner_idx ON public.publications USING btree (owner_id);


--
-- Name: sales_import_owner_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sales_import_owner_idx ON public.sales_imports USING btree (owner_id, created_at);


--
-- Name: whatsapp_schedule_automatic_slot; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX whatsapp_schedule_automatic_slot ON public.whatsapp_schedule USING btree (owner_id, scheduled_at) WHERE automatic;


--
-- Name: whatsapp_schedule_due; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX whatsapp_schedule_due ON public.whatsapp_schedule USING btree (owner_id, scheduled_at) WHERE (status = 'pending'::text);


--
-- Name: clicks clicks_publication_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clicks
    ADD CONSTRAINT clicks_publication_id_fkey FOREIGN KEY (publication_id) REFERENCES public.publications(id);


--
-- Name: publications publications_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.publications
    ADD CONSTRAINT publications_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id);


--
-- Name: publications publications_offer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.publications
    ADD CONSTRAINT publications_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES public.offers(id);


--
-- Name: whatsapp_schedule whatsapp_schedule_publication_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_schedule
    ADD CONSTRAINT whatsapp_schedule_publication_id_fkey FOREIGN KEY (publication_id) REFERENCES public.publications(id);


--
-- PostgreSQL database dump complete
--

\unrestrict InVpAf3hc0VotWgF82dXB9LC3QuibBKjPknWVLarDlAMBwge46cyCfJnOn7Ctrl

