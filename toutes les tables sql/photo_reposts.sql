CREATE TABLE public.photo_reports (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    photo_id uuid NOT NULL,
    reporter_id uuid NOT NULL,
    reported_user_id uuid NOT NULL,
    reason text NOT NULL,
    description text,
    status text DEFAULT 'pending'::text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    reviewed_by uuid,
    reviewed_at timestamp with time zone,
    CONSTRAINT photo_reports_reason_check CHECK ((reason = ANY (ARRAY['contenu_inapproprie'::text, 'spam'::text, 'harcelement'::text, 'fausses_informations'::text, 'violation_droits_auteur'::text, 'contenu_haineux'::text, 'autre'::text]))),
    CONSTRAINT photo_reports_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'reviewed'::text, 'resolved'::text, 'dismissed'::text])))
);

ALTER TABLE public.photo_reports
    ADD CONSTRAINT photo_reports_photo_id_reporter_id_key UNIQUE (photo_id, reporter_id);

ALTER TABLE public.photo_reports
    ADD CONSTRAINT photo_reports_pkey PRIMARY KEY (id);

CREATE INDEX idx_photo_reports_created_at ON public.photo_reports USING btree (created_at);

CREATE INDEX idx_photo_reports_photo_id ON public.photo_reports USING btree (photo_id);

CREATE INDEX idx_photo_reports_status ON public.photo_reports USING btree (status);

CREATE TRIGGER update_photo_reports_updated_at BEFORE UPDATE ON public.photo_reports FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.photo_reports
    ADD CONSTRAINT photo_reports_photo_id_fkey FOREIGN KEY (photo_id) REFERENCES public.photos(id) ON DELETE CASCADE;

ALTER TABLE public.photo_reports
    ADD CONSTRAINT photo_reports_reported_user_id_fkey FOREIGN KEY (reported_user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.photo_reports
    ADD CONSTRAINT photo_reports_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.photo_reports
    ADD CONSTRAINT photo_reports_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.utilisateurs(id);
