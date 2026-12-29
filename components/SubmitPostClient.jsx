'use client'

import { useState, useRef } from 'react'
import { useRouter }        from 'next/navigation'
import { createClient }     from '@/utils/supabase/client'
import Link                 from 'next/link'
import FlairBadge           from '@/components/FlairBadge'
import LazyRichTextEditor   from '@/components/LazyRichTextEditor'
import CommunityPicker      from '@/components/posts/CommunityPicker'
import { getPostRefusal }    from '@/lib/postRefusal'
import { getRateLimitError } from '@/lib/rateLimits'
import { getPostBodyError }  from '@/lib/validation'

// The code of an error from the database when its rules don't allow the post.
const NOT_ALLOWED_CODE = '42501'

const POST_TYPES = [
  {
    id: 'text',
    label: 'Text',
    icon: (
      <svg width="15" height="15" viewBox="0 0 14 14" fill="none">
        <path d="M2 3h10M2 7h7M2 11h5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
      </svg>
    ),
  },
  {
    id: 'image',
    label: 'Image',
    icon: (
      <svg width="15" height="15" viewBox="0 0 14 14" fill="none">
        <rect x="1.5" y="2.5" width="11" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
        <circle cx="5" cy="6" r="1" fill="currentColor"/>
        <path d="M2 10l3-3 2.5 2.5L10 7l2.5 3" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    id: 'link',
    label: 'Link',
    icon: (
      <svg width="15" height="15" viewBox="0 0 14 14" fill="none">
        <path d="M5.5 8.5a3.5 3.5 0 005 0l2-2a3.5 3.5 0 00-5-5L6.5 2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
        <path d="M8.5 5.5a3.5 3.5 0 00-5 0L1.5 7.5a3.5 3.5 0 005 5l1-1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
      </svg>
    ),
  },
]

async function getSubmitError(supabase, error, post) {
  if (error.code === NOT_ALLOWED_CODE) return getPostRefusal(supabase, post)
  return getRateLimitError(error) ?? 'Failed to create post. Please try again.'
}

// `communities` come from getPostableCommunities. `initialCommunity` is the one that is
// already chosen, if any.
export default function SubmitPostClient({ communities, initialCommunity = null, userId, cancelHref }) {
  const [community,   setCommunity]   = useState(initialCommunity)
  const [postType,    setPostType]    = useState('text')
  const [title,       setTitle]       = useState('')
  const [body,        setBody]        = useState('')
  const [linkUrl,     setLinkUrl]     = useState('')
  const [imageUrl,    setImageUrl]    = useState('')
  const [selectedFlair, setSelectedFlair] = useState(null) // flair object or null
  const [uploading,   setUploading]   = useState(false)
  const [submitting,  setSubmitting]  = useState(false)
  const [errors,      setErrors]      = useState({})
  const imageInputRef = useRef()
  const communityRef  = useRef()
  const supabase      = createClient()
  const router        = useRouter()

  const flairs = community?.flairs ?? []

  // Flairs belong to one community, so the chosen one can't stay. Everything else does.
  function changeCommunity(newCommunity) {
    setCommunity(newCommunity)
    setSelectedFlair(null)
    setErrors(prev => ({ ...prev, community: null, submit: null }))
  }

  // ── Validate ──────────────────────────────────────────────────────────
  function validate() {
    const e = {}
    if (!community)                                 e.community = 'Community is required'
    if (!title.trim())                              e.title = 'Title is required'
    if (title.trim().length > 300)                  e.title = 'Title must be under 300 characters'
    if (postType === 'link' && !linkUrl.trim())     e.link  = 'Link URL is required'
    if (postType === 'image' && !imageUrl)          e.image = 'Please upload an image'
    const bodyError = postType === 'text' && getPostBodyError(body)
    if (bodyError)                                  e.body  = bodyError
    return e
  }

  // ── Image upload ───────────────────────────────────────────────────────
  async function handleImageUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    const ext      = file.name.split('.').pop()
    const filePath = `${userId}/${Date.now()}.${ext}`

    const { error } = await supabase.storage
      .from('post-images')
      .upload(filePath, file, { upsert: true })

    if (error) {
      setErrors(prev => ({ ...prev, image: 'Upload failed. Try again.' }))
      setUploading(false)
      return
    }

    const { data: { publicUrl } } = supabase.storage
      .from('post-images')
      .getPublicUrl(filePath)

    setImageUrl(publicUrl)
    setErrors(prev => ({ ...prev, image: null }))
    setUploading(false)
  }

  // ── Submit ────────────────────────────────────────────────────────────
  async function handleSubmit() {
    const e = validate()
    if (Object.keys(e).length > 0) {
      setErrors(e)
      // It is at the top of the form, which can be out of sight.
      if (e.community) communityRef.current.focus()
      return
    }

    setSubmitting(true)

    const payload = {
      title:        title.trim(),
      type:         postType,
      community_id: community.id,
      author_id:    userId,
      flair_id:     selectedFlair?.id ?? null,
      body:         postType === 'text'  ? body           : null,
      link_url:     postType === 'link'  ? linkUrl.trim() : null,
      image_url:    postType === 'image' ? imageUrl       : null,
    }

    const { data: post, error } = await supabase
      .from('posts')
      .insert(payload)
      .select('id')
      .single()

    if (error) {
      const submitError = await getSubmitError(supabase, error, {
        community,
        flairId: payload.flair_id,
        userId,
      })
      setErrors({ submit: submitError })
      setSubmitting(false)
      return
    }

    router.push(`/post/${post.id}`)
  }

  const titleLen = title.length

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 font-sans">

      <h1 className="text-base font-bold text-mv-text tracking-tight mb-6">
        Create a post
      </h1>

      <CommunityPicker
        ref={communityRef}
        communities={communities}
        community={community}
        onChange={changeCommunity}
        error={errors.community}
      />

      <div className="bg-mv-surface border border-mv-border rounded-2xl overflow-hidden">

        {/* Post type tabs */}
        <div className="flex border-b border-mv-border">
          {POST_TYPES.map(type => (
            <button
              key={type.id}
              type="button"
              onClick={() => { setPostType(type.id); setErrors({}) }}
              className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-semibold transition-all border-b-2 -mb-px
                ${postType === type.id
                  ? 'text-mv-text border-mv-primary bg-mv-surface-2/50'
                  : 'text-mv-dim border-transparent hover:text-mv-muted hover:bg-mv-surface-2/30'
                }`}
            >
              {type.icon}
              {type.label}
            </button>
          ))}
        </div>

        <div className="p-5 space-y-4">

          {/* Title */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-mv-muted">Title</label>
              <span className={`text-xs ${titleLen > 280 ? 'text-red-400' : 'text-mv-dim'}`}>
                {titleLen}/300
              </span>
            </div>
            <input
              type="text"
              value={title}
              onChange={e => { setTitle(e.target.value); setErrors(prev => ({ ...prev, title: null })) }}
              placeholder="An interesting title…"
              maxLength={300}
              className={`w-full bg-mv-surface-2 border rounded-xl px-4 py-2.5 text-sm text-mv-text placeholder:text-mv-dim outline-none transition-colors
                ${errors.title ? 'border-red-400/50 focus:border-red-400' : 'border-mv-border focus:border-mv-primary/50'}`}
            />
            {errors.title && <p className="text-xs text-red-400">{errors.title}</p>}
          </div>

          {/* ── Flair picker ── only shown if community has flairs ── */}
          {flairs.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-mv-muted">
                Flair
                <span className="text-mv-dim font-normal ml-1">(optional)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {/* None option */}
                <button
                  type="button"
                  onClick={() => setSelectedFlair(null)}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md border transition-all
                    ${selectedFlair === null
                      ? 'bg-mv-surface border-mv-primary/60 text-mv-muted'
                      : 'bg-mv-surface-2 border-mv-border text-mv-dim hover:border-mv-border hover:text-mv-muted'
                    }`}
                >
                  {selectedFlair === null && (
                    <svg width="9" height="9" viewBox="0 0 10 10" fill="none">
                      <path d="M2 5.5l2 2 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                  None
                </button>

                {/* Flair options */}
                {flairs.map(flair => (
                  <div key={flair.id} className="relative min-w-0">
                    <FlairBadge
                      name={flair.name}
                      color={flair.color}
                      active={selectedFlair?.id === flair.id}
                      onClick={() => setSelectedFlair(
                        selectedFlair?.id === flair.id ? null : flair
                      )}
                    />
                    {selectedFlair?.id === flair.id && (
                      <span
                        style={{
                          position: 'absolute', top: '-5px', right: '-5px',
                          width: '14px', height: '14px', borderRadius: '50%',
                          background: flair.color,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          border: '2px solid var(--mv-surface)',
                        }}
                      >
                        <svg width="7" height="7" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5.5l2 2 4-4" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* Selected flair preview */}
              {selectedFlair && (
                <p className="text-xs text-mv-dim">
                  Post will be tagged as{' '}
                  <FlairBadge name={selectedFlair.name} color={selectedFlair.color} size="xs" />
                </p>
              )}
            </div>
          )}

          {/* Text body */}
          {postType === 'text' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-mv-muted">Body</label>
              <LazyRichTextEditor
                content={body}
                onChange={val => { setBody(val); setErrors(prev => ({ ...prev, body: null })) }}
                placeholder="Share your thoughts…"
              />
              {errors.body && <p className="text-xs text-red-400">{errors.body}</p>}
            </div>
          )}

          {/* Image upload */}
          {postType === 'image' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-mv-muted">Image</label>
              {imageUrl ? (
                <div className="relative group rounded-xl overflow-hidden border border-mv-border">
                  <img src={imageUrl} alt="Preview" className="w-full max-h-72 object-cover" />
                  <button
                    type="button"
                    onClick={() => { setImageUrl(''); imageInputRef.current.value = '' }}
                    className="absolute top-2 right-2 w-7 h-7 bg-black/50 hover:bg-black/70 text-white rounded-lg flex items-center justify-center transition-colors"
                  >
                    <svg width="11" height="11" viewBox="0 0 14 14" fill="none">
                      <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={uploading}
                  className={`w-full border-2 border-dashed rounded-xl py-10 flex flex-col items-center gap-2 transition-colors
                    ${errors.image ? 'border-red-400/40' : 'border-mv-border hover:border-mv-primary/40'}`}
                >
                  {uploading ? (
                    <>
                      <svg className="animate-spin text-mv-dim" width="20" height="20" viewBox="0 0 12 12" fill="none">
                        <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.5" strokeDasharray="14 6"/>
                      </svg>
                      <span className="text-xs text-mv-dim">Uploading…</span>
                    </>
                  ) : (
                    <>
                      <svg width="22" height="22" viewBox="0 0 14 14" fill="none" className="text-mv-dim">
                        <rect x="1.5" y="2.5" width="11" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
                        <circle cx="5" cy="6" r="1" fill="currentColor"/>
                        <path d="M2 10l3-3 2.5 2.5L10 7l2.5 3" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span className="text-xs text-mv-dim">Click to upload an image</span>
                      <span className="text-xs text-mv-dim opacity-60">PNG, JPG, GIF up to 10MB</span>
                    </>
                  )}
                </button>
              )}
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
              {errors.image && <p className="text-xs text-red-400">{errors.image}</p>}
            </div>
          )}

          {/* Link URL */}
          {postType === 'link' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-mv-muted">URL</label>
              <div className={`flex items-center gap-2 bg-mv-surface-2 border rounded-xl px-3 transition-colors
                ${errors.link ? 'border-red-400/50' : 'border-mv-border focus-within:border-mv-primary/50'}`}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-mv-dim shrink-0">
                  <path d="M5.5 8.5a3.5 3.5 0 005 0l2-2a3.5 3.5 0 00-5-5L6.5 2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                  <path d="M8.5 5.5a3.5 3.5 0 00-5 0L1.5 7.5a3.5 3.5 0 005 5l1-1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                </svg>
                <input
                  type="url"
                  value={linkUrl}
                  onChange={e => { setLinkUrl(e.target.value); setErrors(prev => ({ ...prev, link: null })) }}
                  placeholder="https://example.com"
                  className="flex-1 min-w-0 bg-transparent py-2.5 text-sm text-mv-text placeholder:text-mv-dim outline-none"
                />
              </div>
              {errors.link && <p className="text-xs text-red-400">{errors.link}</p>}
            </div>
          )}

          {errors.submit && (
            <p className="text-xs text-red-400 bg-red-400/10 border border-red-400/20 rounded-xl px-3 py-2">
              {errors.submit}
            </p>
          )}

        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-mv-border flex items-center justify-between">
          <Link
            href={cancelHref}
            className="text-xs font-semibold text-mv-dim hover:text-mv-muted border border-mv-border hover:border-mv-primary/40 px-4 py-2 rounded-xl transition-colors"
          >
            Cancel
          </Link>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || !title.trim()}
            className="flex items-center gap-2 text-xs font-semibold text-white bg-mv-primary hover:bg-mv-primary/90 px-5 py-2 rounded-xl transition-colors disabled:opacity-50"
          >
            {submitting && (
              <svg className="animate-spin" width="12" height="12" viewBox="0 0 12 12" fill="none">
                <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.5" strokeDasharray="14 6"/>
              </svg>
            )}
            {submitting ? 'Posting…' : 'Post'}
          </button>
        </div>

      </div>
    </div>
  )
}