CREATE TABLE public.produit_interet (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    product_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.produit_interet
    ADD CONSTRAINT produit_interet_pkey PRIMARY KEY (id);

ALTER TABLE public.produit_interet
    ADD CONSTRAINT produit_interet_user_id_product_id_key UNIQUE (user_id, product_id);

ALTER TABLE public.produit_interet
    ADD CONSTRAINT produit_interet_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;

ALTER TABLE public.produit_interet
    ADD CONSTRAINT produit_interet_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;
