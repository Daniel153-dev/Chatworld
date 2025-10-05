CREATE TABLE public.products (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id uuid NOT NULL,
    nom text NOT NULL,
    prix real NOT NULL,
    pays text NOT NULL,
    photo_url text NOT NULL,
    stock integer NOT NULL,
    categorie text NOT NULL,
    est_produit_payant boolean DEFAULT false NOT NULL,
    date_expiration timestamp with time zone
);

ALTER TABLE public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);

ALTER TABLE public.products
    ADD CONSTRAINT products_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id);
