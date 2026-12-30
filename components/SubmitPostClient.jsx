'use client'

import { useState, useRef } from 'react'
import { useRouter }        from 'next/navigation'
import { createClient }     from '@/utils/supabase/client'
import Link                 from 'next/link'
import FlairBadge           from '@/components/FlairBadge'
import LazyRichTextEditor   from '@/components/LazyRichTextEditor'
import Spinner              from '@/components/Spinner'
import CommunityPicker      from '@/components/posts/CommunityPicker'
import PostImageField       from '@/components/posts/PostImageField'
import { POST_IMAGES }       from '@/lib/images/rules'
import { useImageChoice }    from '@/lib/images/useImageChoice'
import { getPostRefusal }    from '@/lib/postRefusal'
import { getTextFromHtml }   from '@/lib/htmlText'
import { getRateLimitError } from '@/lib/rateLimits'
import { savePost }          from '@/lib/savePost'
import { SIGNED_OUT_ERROR, isSignedOut } from '@/lib/signedOut'
import { useIsGone }         from '@/lib/useIsGone'
import { useLeaveWarning }   from '@/lib/useLeaveWarning'
import { getLinkError, getPostBodyError } from '@/lib/validation'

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
  if (await isSignedOut()) return SIGNED_OUT_ERROR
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
  const [selectedFlair, setSelectedFlair] = useState(null) // flair object or null
  const [submitting,  setSubmitting]  = useState(false)
  const [isPosted,    setIsPosted]    = useState(false)
  const [errors,      setErrors]      = useState({})
  const imageChoice   = useImageChoice(POST_IMAGES)
  const hasLeft       = useIsGone()
  const communityRef  = useRef()
  const supabase      = createClient()
  const router        = useRouter()

  const flairs = community?.flairs ?? []
  const hasText = [title, getTextFromHtml(body), linkUrl].some(text => text.trim() !== '')

  useLeaveWarning(hasText && !isPosted)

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
    const linkError = postType === 'link' && getLinkError(linkUrl.trim())
    if (linkError)                                  e.link  = linkError
    if (postType === 'image' && !imageChoice.image) e.image = 'Please choose an image'
    const bodyError = postType === 'text' && getPostBodyError(body)
    if (bodyError)                                  e.body  = bodyError
    return e
  }

  // ── Submit ────────────────────────────────────────────────────────────
  async function handleSubmit() {
    const e = validate()
    if (Object.keys(e).length > 0) {
      setErrors(e)
      if (e.image) imageChoice.setError(e.image)
      // It is at the top of the form, which can be out of sight.
      if (e.community) communityRef.current.focus()
      return
    }

    setSubmitting(true)
    setErrors({})

    const newPost = {
      title:        title.trim(),
      type:         postType,
      community_id: community.id,
      author_id:    userId,
      flair_id:     selectedFlair?.id ?? null,
      body:         postType === 'text' ? body           : null,
      link_url:     postType === 'link' ? linkUrl.trim() : null,
    }

    const { id, imageError, error } = await savePost(supabase, {
      post: newPost,
      image: postType === 'image' ? imageChoice.image : null,
      hasLeft,
    })

    if (imageError) {
      imageChoice.setError(imageError)
      setSubmitting(false)
      return
    }
    if (error) {
      const submitError = await getSubmitError(supabase, error, {
        community,
        flairId: newPost.flair_id,
        userId,
      })
      setErrors({ submit: submitError })
      setSubmitting(false)
      return
    }
    if (!id) return

    setIsPosted(true)
    router.push(`/post/${id}`)
  }

  const titleLen = title.length
  const savingLabel = postType === 'image' ? 'Uploading…' : 'Posting…'

  // A change made while the post is being saved would be lost.
  return (
    <fieldset disabled={submitting} className="max-w-2xl min-w-0 mx-auto px-4 py-8 font-sans">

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

          {postType === 'image' && <PostImageField choice={imageChoice} />}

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
            {submitting && <Spinner size={12} />}
            {submitting ? savingLabel : 'Post'}
          </button>
        </div>

      </div>
    </fieldset>
  )
}