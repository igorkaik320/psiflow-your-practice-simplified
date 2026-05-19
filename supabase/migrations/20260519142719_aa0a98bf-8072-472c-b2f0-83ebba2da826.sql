
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- Restrict listing on public buckets: only allow SELECT on direct path matches, not bucket listing.
-- Replace broad SELECT with owner-scoped SELECT (still public read via signed/cdn url for known paths)
DROP POLICY IF EXISTS "Public read avatars" ON storage.objects;
DROP POLICY IF EXISTS "Public read assinaturas" ON storage.objects;

-- Allow reading specific objects (still public files via direct URL), but prevent listing arbitrary content.
-- Since buckets are public, files are served via public URL regardless of policy; we restrict the SELECT used by list APIs to owner only.
CREATE POLICY "Owner list avatars" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Owner list assinaturas" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'assinaturas' AND auth.uid()::text = (storage.foldername(name))[1]);
