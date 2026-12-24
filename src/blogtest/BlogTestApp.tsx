import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  BlogStoreSnapshot,
  StoredMediaAsset,
  createActivityLog,
  getSavedAdminSession,
  hydrateBlogStore,
  loadLocalStoreSnapshot,
  persistArticles,
  persistCategories,
  persistLogs,
  persistMedia,
  persistSettings,
  persistVisibility,
  saveAdminSession,
  saveBlogLang,
} from './blogStore';
import {
  BlogAdminUser,
  BlogArticle,
  BlogBackupPayload,
  BlogCategory,
  BlogLang,
  BlogSiteSettings,
} from './types';
import {
  AdminFloatingBar,
  BlogAdminDashboard,
  QuickAdminAuthModal,
} from './components/BlogAdminCms';
import { BlogFooter, BlogHeader, BlogMobileTabBar } from './components/BlogHeaderFooter';
import { BlogHomeView } from './components/BlogHomeSections';
import {
  BlogErrorBoundary,
  DiceBlockCursor,
  SilkScrollProgress,
} from './components/BlogPrimitives';
import {
  BlogAllThingsSubPage,
  BlogArchiveModal,
  BlogArticlePage,
  BlogCriticInterviewSubPage,
  BlogDiscographySubPage,
  BlogLatestSubPage,
} from './components/BlogSubPages';

function safeDecode(seg: string): string {
  try {
    return decodeURIComponent(seg);
  } catch {
    return seg;
  }
}

export default function BlogTestApp({
  onNavigateMainSite,
}: {
  onNavigateMainSite?: (path: string) => void;
}) {
  const [snapshot, setSnapshot] = useState<BlogStoreSnapshot>(() => loadLocalStoreSnapshot());
  const {
    lang: globalLang,
    setLang: setGlobalLang,
    isTranslating,
  } = useLanguage();
  const lang: BlogLang =
    globalLang === 'en' ||
    globalLang === 'zh' ||
    globalLang === 'ja' ||
    globalLang === 'ko'
      ? globalLang
      : 'th';
  const [adminUser, setAdminUser] = useState<BlogAdminUser | null>(() => getSavedAdminSession());
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [initialEditArticle, setInitialEditArticle] = useState<BlogArticle | 'new' | null>(null);
  const [toast, setToast] = useState<{ msg: string; tone: 'ok' | 'error' } | null>(null);

  const [locationState, setLocationState] = useState(() => ({
    pathname: typeof window !== 'undefined' ? window.location.pathname : '/blog',
    search: typeof window !== 'undefined' ? window.location.search : '',
  }));

  const notify = useCallback((msg: string, tone: 'ok' | 'error' = 'ok') => {
    setToast({ msg, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Sync browser history inside /blog/*
  useEffect(() => {
    const onPop = () => {
      setLocationState({
        pathname: window.location.pathname,
        search: window.location.search,
      });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Hydrate PocketBase if available (falls back cleanly to local storage in preview)
  useEffect(() => {
    let active = true;
    hydrateBlogStore().then((next) => {
      if (active) setSnapshot(next);
    });
    return () => {
      active = false;
    };
  }, []);

  // Load Sedgwick Ave font dynamically for /blog without modifying main site initial paint
  useEffect(() => {
    const linkId = 'bt-sedgwick-font';
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Sedgwick+Ave&display=swap';
      document.head.appendChild(link);
    }
    const prevTitle = document.title;
    document.title = 'BLOG | PRIZE FOR DICE';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  const navigate = useCallback((rawTarget: string) => {
    const [rawPath, rawSearch = ''] = rawTarget.split('?');
    const cleanPath = rawPath.startsWith('/blog')
      ? rawPath
      : `/blog${rawPath.startsWith('/') ? rawPath : `/${rawPath}`}`;
    const fullUrl = rawSearch ? `${cleanPath}?${rawSearch}` : cleanPath;
    window.history.pushState({}, '', fullUrl);
    setLocationState({ pathname: cleanPath, search: rawSearch ? `?${rawSearch}` : '' });
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  const handleBackToMainSite = useCallback(() => {
    if (onNavigateMainSite) {
      onNavigateMainSite('/');
    } else {
      window.location.href = '/';
    }
  }, [onNavigateMainSite]);

  // Secret keyboard shortcut Ctrl+Shift+A / Cmd+Shift+A to open CMS
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        if (adminUser) {
          navigate('/blog/admin');
        } else {
          setAuthModalOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adminUser, navigate]);

  // Honor ?admin=1 query param
  useEffect(() => {
    const params = new URLSearchParams(locationState.search);
    if (params.get('admin') === '1' && !adminUser) {
      setAuthModalOpen(true);
    }
  }, [locationState.search, adminUser]);

  const handleChangeLang = useCallback(
    (nextLang: BlogLang) => {
      if (nextLang === lang && globalLang === nextLang) return;
      saveBlogLang(nextLang);
      // Reload once so AutoTranslateEngine translates every element on the entire page cleanly
      setGlobalLang(nextLang, { reload: true });
    },
    [globalLang, lang, setGlobalLang]
  );

  const publicArticles = useMemo(() => {
    const hidden = new Set(snapshot.visibility.hiddenIds);
    const deleted = new Set(snapshot.visibility.deletedIds);
    return snapshot.articles.filter(
      (a) => a.status === 'published' && !hidden.has(a.id) && !deleted.has(a.id)
    );
  }, [snapshot.articles, snapshot.visibility]);

  const handleOpenArticle = useCallback(
    (article: BlogArticle) => {
      navigate(`/blog/${encodeURIComponent(article.slug)}`);
    },
    [navigate]
  );

  const handleEditArticleInline = useCallback(
    (article: BlogArticle) => {
      setInitialEditArticle(article);
      navigate('/blog/admin');
    },
    [navigate]
  );

  const handleSaveArticle = useCallback(
    (saved: BlogArticle) => {
      setSnapshot((prev) => {
        const exists = prev.articles.some((a) => a.id === saved.id);
        const nextArticles = exists
          ? prev.articles.map((a) => (a.id === saved.id ? saved : a))
          : [saved, ...prev.articles];
        const nextLogs = [
          createActivityLog(
            exists ? 'update' : 'create',
            'article',
            saved.id,
            saved.title,
            adminUser?.name || 'Editorial Desk'
          ),
          ...prev.logs,
        ];
        persistArticles(nextArticles);
        persistLogs(nextLogs);
        return { ...prev, articles: nextArticles, logs: nextLogs };
      });
    },
    [adminUser]
  );

  const handleToggleHideArticle = useCallback(
    (id: string) => {
      setSnapshot((prev) => {
        const set = new Set(prev.visibility.hiddenIds);
        const hiding = !set.has(id);
        if (hiding) set.add(id);
        else set.delete(id);
        const nextVis = { ...prev.visibility, hiddenIds: Array.from(set) };
        const art = prev.articles.find((a) => a.id === id);
        const nextLogs = [
          createActivityLog(
            'hide',
            'article',
            id,
            `${hiding ? 'ซ่อน' : 'แสดง'}: ${art?.title || id}`,
            adminUser?.name || 'Editorial Desk'
          ),
          ...prev.logs,
        ];
        persistVisibility(nextVis);
        persistLogs(nextLogs);
        return { ...prev, visibility: nextVis, logs: nextLogs };
      });
    },
    [adminUser]
  );

  const handleDeleteArticle = useCallback(
    (id: string) => {
      setSnapshot((prev) => {
        const set = new Set(prev.visibility.deletedIds);
        set.add(id);
        const nextVis = { ...prev.visibility, deletedIds: Array.from(set) };
        const art = prev.articles.find((a) => a.id === id);
        const nextLogs = [
          createActivityLog(
            'delete',
            'article',
            id,
            art?.title || id,
            adminUser?.name || 'Editorial Desk'
          ),
          ...prev.logs,
        ];
        persistVisibility(nextVis);
        persistLogs(nextLogs);
        return { ...prev, visibility: nextVis, logs: nextLogs };
      });
      notify('ย้ายบทความลงถังขยะแล้ว (กู้คืนได้)');
    },
    [adminUser, notify]
  );

  const handleRestoreArticle = useCallback(
    (id: string) => {
      setSnapshot((prev) => {
        const nextDeleted = prev.visibility.deletedIds.filter((x) => x !== id);
        const nextVis = { ...prev.visibility, deletedIds: nextDeleted };
        const art = prev.articles.find((a) => a.id === id);
        const nextLogs = [
          createActivityLog(
            'restore',
            'article',
            id,
            art?.title || id,
            adminUser?.name || 'Editorial Desk'
          ),
          ...prev.logs,
        ];
        persistVisibility(nextVis);
        persistLogs(nextLogs);
        return { ...prev, visibility: nextVis, logs: nextLogs };
      });
      notify('กู้คืนบทความเรียบร้อยแล้ว');
    },
    [adminUser, notify]
  );

  const handleSaveSettings = useCallback(
    (nextSettings: BlogSiteSettings) => {
      setSnapshot((prev) => {
        const nextLogs = [
          createActivityLog(
            'settings',
            'settings',
            'main',
            'อัปเดตการตั้งค่าเว็บไซต์',
            adminUser?.name || 'Editorial Desk'
          ),
          ...prev.logs,
        ];
        persistSettings(nextSettings);
        persistLogs(nextLogs);
        return { ...prev, settings: nextSettings, logs: nextLogs };
      });
    },
    [adminUser]
  );

  const handleSaveCategory = useCallback((cat: BlogCategory) => {
    setSnapshot((prev) => {
      const nextCats = [...prev.categories, cat];
      persistCategories(nextCats);
      return { ...prev, categories: nextCats };
    });
  }, []);

  const handleAddMedia = useCallback((asset: StoredMediaAsset) => {
    setSnapshot((prev) => {
      const nextMedia = [asset, ...prev.media];
      persistMedia(nextMedia);
      return { ...prev, media: nextMedia };
    });
  }, []);

  const handleImportBackup = useCallback(
    (payload: BlogBackupPayload) => {
      setSnapshot((prev) => {
        const nextLogs = [
          createActivityLog(
            'import',
            'system',
            'backup',
            `นำเข้าข้อมูลสำรอง ${payload.articles.length} บทความ`,
            adminUser?.name || 'Editorial Desk'
          ),
          ...payload.logs,
        ];
        persistArticles(payload.articles);
        persistCategories(payload.categories);
        persistSettings(payload.settings);
        persistVisibility(payload.visibility);
        persistLogs(nextLogs);
        return {
          ...prev,
          articles: payload.articles,
          categories: payload.categories,
          settings: payload.settings,
          visibility: payload.visibility,
          logs: nextLogs,
        };
      });
    },
    [adminUser]
  );

  const handleLogout = useCallback(() => {
    setAdminUser(null);
    saveAdminSession(null);
    setInitialEditArticle(null);
    if (locationState.pathname === '/blog/admin') {
      navigate('/blog');
    }
    notify('ออกจากระบบบรรณาธิการแล้ว');
  }, [locationState.pathname, navigate, notify]);

  // Nested route parsing under /blog
  const subPath = locationState.pathname.replace(/^\/blog(?:-test)?\/?/, '').replace(/\/+$/, '');
  const searchParams = new URLSearchParams(locationState.search);
  const isAdminRoute = subPath === 'admin';

  const matchedArticle = useMemo(() => {
    if (
      !subPath ||
      subPath === 'the-latest' ||
      subPath === 'discography' ||
      subPath === 'the-critic-and-interview' ||
      subPath === 'all-things-dice' ||
      subPath === 'admin'
    ) {
      return null;
    }
    const decoded = safeDecode(subPath);
    return (
      publicArticles.find((a) => a.slug === decoded || a.slug === subPath || a.id === decoded) ||
      null
    );
  }, [publicArticles, subPath]);

  const relatedArticles = useMemo(() => {
    if (!matchedArticle) return [];
    return publicArticles
      .filter((a) => a.id !== matchedArticle.id)
      .sort((a, b) => Number(b.category === matchedArticle.category) - Number(a.category === matchedArticle.category))
      .slice(0, 3);
  }, [matchedArticle, publicArticles]);

  return (
    <BlogErrorBoundary onReset={() => navigate('/blog')}>
      <div className="bt-root bt-paper-grain min-h-screen bg-[#F7F3EC] text-[#1F1A17] relative">
        <DiceBlockCursor active={!isAdminRoute} />
        <SilkScrollProgress active={!isAdminRoute && !matchedArticle} />

        <BlogHeader
          currentPath={locationState.pathname}
          lang={lang}
          onChangeLang={handleChangeLang}
          onNavigate={navigate}
          onBackToMainSite={handleBackToMainSite}
          onOpenSearch={() => setArchiveOpen(true)}
          settings={snapshot.settings}
        />

        <main className="overflow-x-clip">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={isAdminRoute ? 'admin' : locationState.pathname}
              initial={{ opacity: 0, y: 12, scale: 0.994 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.996 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            >
              {isAdminRoute ? (
                adminUser ? (
                  <BlogAdminDashboard
                    snapshot={snapshot}
                    user={adminUser}
                    onSaveArticle={handleSaveArticle}
                    onToggleHideArticle={handleToggleHideArticle}
                    onDeleteArticle={handleDeleteArticle}
                    onRestoreArticle={handleRestoreArticle}
                    onSaveSettings={handleSaveSettings}
                    onSaveCategory={handleSaveCategory}
                    onAddMedia={handleAddMedia}
                    onImportBackup={handleImportBackup}
                    onLogout={handleLogout}
                    onExitToSite={() => navigate('/blog')}
                    onNotify={notify}
                    initialEditingArticle={initialEditArticle}
                    onClearInitialEdit={() => setInitialEditArticle(null)}
                  />
                ) : (
                  <div className="min-h-screen pt-32 px-6 flex items-center justify-center bg-[#F7F3EC]">
                    <div className="max-w-md w-full bg-[#FCF9F4] border border-[#D8CFC0] p-10 text-center space-y-5">
                      <p className="bt-font-en text-[11px] font-semibold tracking-[0.2em] text-[#A52B35] uppercase">
                        Editorial Desk
                      </p>
                      <h1 className="text-2xl font-bold text-[#1F1A17]">พื้นที่เฉพาะทีมบรรณาธิการ</h1>
                      <p className="text-sm text-[#6B6056] leading-relaxed">
                        กรุณาเข้าสู่ระบบด้วยอีเมลทีมบรรณาธิการเพื่อจัดการบทความและการตั้งค่าเว็บไซต์
                      </p>
                      <button
                        type="button"
                        onClick={() => setAuthModalOpen(true)}
                        className="px-6 py-2.5 rounded-[2px] bg-[#1F1A17] text-[#F7F3EC] text-xs font-semibold tracking-[0.12em] uppercase hover:bg-[#A52B35] transition-colors cursor-pointer"
                      >
                        เข้าสู่ระบบ CMS
                      </button>
                    </div>
                  </div>
                )
              ) : subPath === 'the-latest' ? (
                <BlogLatestSubPage
                  articles={publicArticles}
                  onOpenArticle={handleOpenArticle}
                  onNavigate={navigate}
                />
              ) : subPath === 'discography' ? (
                <BlogDiscographySubPage
                  articles={publicArticles}
                  onOpenArticle={handleOpenArticle}
                  onNavigate={navigate}
                />
              ) : subPath === 'the-critic-and-interview' ? (
                <BlogCriticInterviewSubPage
                  articles={publicArticles}
                  initialTab={searchParams.get('tab') === 'interview' ? 'interview' : 'critic'}
                  onOpenArticle={handleOpenArticle}
                  onNavigate={navigate}
                />
              ) : subPath === 'all-things-dice' ? (
                <BlogAllThingsSubPage
                  articles={publicArticles}
                  categories={snapshot.categories}
                  initialCategory={searchParams.get('cat') || undefined}
                  onOpenArticle={handleOpenArticle}
                  onNavigate={navigate}
                />
              ) : matchedArticle ? (
                <BlogArticlePage
                  article={matchedArticle}
                  related={relatedArticles}
                  lang={lang}
                  isTranslating={isTranslating}
                  onChangeLang={handleChangeLang}
                  onOpenArticle={handleOpenArticle}
                  onNavigate={navigate}
                  onNotify={notify}
                />
              ) : subPath ? (
                <div className="min-h-screen pt-32 pb-20 px-6 flex items-center justify-center bg-[#F7F3EC]">
                  <div className="max-w-md text-center space-y-5 border-y border-[#D8CFC0] py-12">
                    <p className="bt-font-serif italic text-3xl text-[#A52B35]">
                      404 · Not Found
                    </p>
                    <h1 className="text-3xl font-bold text-[#1F1A17]">ไม่พบบทความนี้</h1>
                    <p className="text-sm text-[#6B6056]">
                      บทความที่คุณกำลังมองหาอาจถูกย้ายหรือซ่อนไว้ชั่วคราว
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/blog')}
                      className="px-6 py-2.5 rounded-[2px] bg-[#1F1A17] text-[#F7F3EC] text-xs font-semibold tracking-[0.12em] uppercase hover:bg-[#A52B35] transition-colors cursor-pointer"
                    >
                      กลับหน้าแรก Journal
                    </button>
                  </div>
                </div>
              ) : (
                <BlogHomeView
                  articles={publicArticles}
                  categories={snapshot.categories}
                  settings={snapshot.settings}
                  isAdminMode={Boolean(adminUser)}
                  onOpenArticle={handleOpenArticle}
                  onNavigate={navigate}
                  onEditArticle={handleEditArticleInline}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {!isAdminRoute && (
          <>
            <BlogFooter
              settings={snapshot.settings}
              onNavigate={navigate}
              onBackToMainSite={handleBackToMainSite}
              onOpenSearch={() => setArchiveOpen(true)}
            />
            <BlogMobileTabBar
              currentPath={locationState.pathname}
              onNavigate={navigate}
              onBackToMainSite={handleBackToMainSite}
              onOpenSearch={() => setArchiveOpen(true)}
            />
          </>
        )}

        <BlogArchiveModal
          open={archiveOpen}
          articles={publicArticles}
          onClose={() => setArchiveOpen(false)}
          onSelectArticle={handleOpenArticle}
        />

        <QuickAdminAuthModal
          open={authModalOpen}
          admins={snapshot.admins}
          onClose={() => setAuthModalOpen(false)}
          onAuthenticated={(user) => {
            setAdminUser(user);
            saveAdminSession(user);
            setAuthModalOpen(false);
            notify(`ยินดีต้อนรับ ${user.name}`);
            navigate('/blog/admin');
          }}
        />

        {adminUser && !isAdminRoute && (
          <AdminFloatingBar
            user={adminUser}
            onOpenDashboard={() => navigate('/blog/admin')}
            onNewArticle={() => {
              setInitialEditArticle('new');
              navigate('/blog/admin');
            }}
            onLogout={handleLogout}
          />
        )}

        {/* Toast feedback */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className={`fixed top-20 right-5 z-[100] px-4 py-2.5 rounded-[2px] text-xs font-medium tracking-wide shadow-lg border ${
                toast.tone === 'error'
                  ? 'bg-[#A52B35] text-[#FCF9F4] border-[#8C222B]'
                  : 'bg-[#12231C] text-[#F5EFE5] border-[#B0935A]/45'
              }`}
            >
              {toast.msg}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </BlogErrorBoundary>
  );
}
