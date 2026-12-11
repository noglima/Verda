import { useMemo, useState } from 'react';
import { ArrowLeft, Bookmark, BookOpen, CheckCircle2, Clock } from 'lucide-react';
import {
  EDUCATION_ARTICLES,
  EDUCATION_CATEGORIES,
  type EducationArticle,
  type EducationCategory,
} from '../data/educationContent';
import { saveLearningProgress } from '../lib/firestoreService';
import type { LearningProgress } from '../types/finance';

interface EducationViewProps {
  uid: string;
  learningProgress: LearningProgress[];
  onNotify: (msg: string) => void;
}

export function EducationView({ uid, learningProgress, onNotify }: EducationViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'favorites' | EducationCategory>('all');
  const [activeArticle, setActiveArticle] = useState<EducationArticle | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const progressMap = useMemo(() => {
    const map = new Map<string, LearningProgress>();
    learningProgress.forEach((p) => map.set(p.articleId, p));
    return map;
  }, [learningProgress]);

  const readCount = useMemo(
    () => EDUCATION_ARTICLES.filter((a) => progressMap.get(a.id)?.isRead).length,
    [progressMap]
  );

  const continueArticle = useMemo(() => {
    const sorted = learningProgress
      .filter((p) => !p.isRead && p.progressPct > 0)
      .sort((a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0));
    if (sorted.length > 0) {
      return EDUCATION_ARTICLES.find((a) => a.id === sorted[0].articleId) || null;
    }
    return EDUCATION_ARTICLES.find((a) => !progressMap.get(a.id)?.isRead) || null;
  }, [learningProgress, progressMap]);

  const filteredArticles = useMemo(() => {
    return EDUCATION_ARTICLES.filter((art) => {
      if (selectedCategory === 'all') return true;
      if (selectedCategory === 'favorites') return Boolean(progressMap.get(art.id)?.isFavorite);
      return art.category === selectedCategory;
    });
  }, [selectedCategory, progressMap]);

  const openArticle = async (article: EducationArticle) => {
    setActiveArticle(article);
    const existing = progressMap.get(article.id);
    if (!existing) {
      await saveLearningProgress(uid, article.id, {
        isRead: false,
        isFavorite: false,
        progressPct: 35,
        lastPosition: 1,
      });
    }
  };

  const toggleRead = async (article: EducationArticle) => {
    const existing = progressMap.get(article.id);
    const nextRead = !existing?.isRead;
    await saveLearningProgress(uid, article.id, {
      isRead: nextRead,
      isFavorite: existing?.isFavorite ?? false,
      progressPct: nextRead ? 100 : 50,
      lastPosition: existing?.lastPosition ?? 1,
    });
    onNotify(nextRead ? 'Conteúdo marcado como lido.' : 'Marcado como em andamento.');
  };

  const toggleFavorite = async (article: EducationArticle) => {
    const existing = progressMap.get(article.id);
    const nextFav = !existing?.isFavorite;
    await saveLearningProgress(uid, article.id, {
      isRead: existing?.isRead ?? false,
      isFavorite: nextFav,
      progressPct: existing?.progressPct ?? 0,
      lastPosition: existing?.lastPosition ?? 0,
    });
    onNotify(nextFav ? 'Artigo salvo nos favoritos.' : 'Removido dos favoritos.');
  };

  const handleSectionScrollProgress = async (article: EducationArticle, pct: number) => {
    const existing = progressMap.get(article.id);
    if (existing && existing.progressPct >= pct) return;
    await saveLearningProgress(uid, article.id, {
      isRead: pct >= 100 ? true : (existing?.isRead ?? false),
      isFavorite: existing?.isFavorite ?? false,
      progressPct: pct,
      lastPosition: pct,
    });
  };

  if (activeArticle) {
    const state = progressMap.get(activeArticle.id);
    const isRead = state?.isRead ?? false;
    const isFav = state?.isFavorite ?? false;

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            onClick={() => setActiveArticle(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#14452F] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar à biblioteca
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => toggleFavorite(activeArticle)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                isFav
                  ? 'bg-[#E7F2EC] border-[#14452F] text-[#14452F]'
                  : 'bg-white border-[#E4E8E5] text-[#4D5E55]'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isFav ? 'fill-[#14452F]' : ''}`} />
              {isFav ? 'Favorito' : 'Salvar'}
            </button>
            <button
              onClick={() => toggleRead(activeArticle)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                isRead
                  ? 'bg-[#14452F] text-white'
                  : 'bg-[#E7F2EC] text-[#14452F] hover:bg-[#D5E9DD]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {isRead ? 'Lido' : 'Marcar como lido'}
            </button>
          </div>
        </div>

        <article className="bg-white border border-[#E4E8E5] rounded-2xl overflow-hidden">
          {activeArticle.imageUrl && !failedImages[activeArticle.id] && (
            <div className="h-64 w-full overflow-hidden bg-[#EFF2F0]">
              <img
                src={activeArticle.imageUrl}
                alt={activeArticle.title}
                referrerPolicy="no-referrer"
                onError={() => setFailedImages((prev) => ({ ...prev, [activeArticle.id]: true }))}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="p-8 md:p-10 space-y-6">
            <div className="text-xs text-[#64746B] flex items-center gap-2">
              <span className="font-medium text-[#14452F]">{activeArticle.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeArticle.readTimeMin} min de leitura</span>
            </div>

            <h1 className="text-2xl md:text-3xl font-bold text-[#132019] leading-tight text-balance">
              {activeArticle.title}
            </h1>

            <p className="text-base text-[#4D5E55] leading-relaxed border-b border-[#E4E8E5] pb-6">
              {activeArticle.summary}
            </p>

            <div className="space-y-6">
              {activeArticle.sections.map((sec, idx) => (
                <section
                  key={sec.heading}
                  onMouseEnter={() =>
                    handleSectionScrollProgress(
                      activeArticle,
                      Math.round(((idx + 1) / activeArticle.sections.length) * 100)
                    )
                  }
                  className="space-y-2.5"
                >
                  <h2 className="text-lg font-semibold text-[#132019]">{sec.heading}</h2>
                  {sec.paragraphs.map((p, pIdx) => (
                    <p key={pIdx} className="text-[15px] text-[#303E36] leading-relaxed">
                      {p}
                    </p>
                  ))}
                </section>
              ))}
            </div>

            <div className="p-5 rounded-xl bg-[#F4F7F5] border border-[#E4E8E5]">
              <p className="text-xs font-medium text-[#14452F] mb-1">Ponto principal</p>
              <p className="text-sm text-[#132019] leading-relaxed">{activeArticle.keyTakeaway}</p>
            </div>
          </div>
        </article>
      </div>
    );
  }

  const overallPct = Math.round((readCount / EDUCATION_ARTICLES.length) * 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#132019]">Educação financeira</h2>
          <p className="text-sm text-[#64746B]">
            Biblioteca digital objetiva para fortalecer suas decisões financeiras no dia a dia.
          </p>
        </div>

        <div className="bg-white border border-[#E4E8E5] rounded-xl px-4 py-3 min-w-[220px]">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-[#64746B]">Progresso de leitura</span>
            <span className="font-mono-num font-semibold text-[#14452F]">
              {readCount}/{EDUCATION_ARTICLES.length} ({overallPct}%)
            </span>
          </div>
          <div className="h-2 bg-[#EFF2F0] rounded-full overflow-hidden">
            <div style={{ width: `${overallPct}%` }} className="h-full bg-[#14452F] rounded-full" />
          </div>
        </div>
      </div>

      {/* Continue where you left off */}
      {continueArticle && (
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#2E7D5B]">Continuar de onde parou</p>
            <h3 className="text-base font-semibold text-[#132019]">{continueArticle.title}</h3>
            <p className="text-xs text-[#64746B]">
              {continueArticle.category} · {continueArticle.readTimeMin} min de leitura
            </p>
          </div>
          <button
            onClick={() => openArticle(continueArticle)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#14452F] text-white text-sm font-medium rounded-lg hover:bg-[#0F3524] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            Continuar leitura
          </button>
        </div>
      )}

      {/* Category Filters */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-[#14452F] text-white'
              : 'bg-white border border-[#E4E8E5] text-[#4D5E55] hover:text-[#132019]'
          }`}
        >
          Todos os temas
        </button>
        <button
          onClick={() => setSelectedCategory('favorites')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
            selectedCategory === 'favorites'
              ? 'bg-[#14452F] text-white'
              : 'bg-white border border-[#E4E8E5] text-[#4D5E55] hover:text-[#132019]'
          }`}
        >
          Favoritos
        </button>
        {EDUCATION_CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#14452F] text-white'
                : 'bg-white border border-[#E4E8E5] text-[#4D5E55] hover:text-[#132019]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Articles Grid */}
      {filteredArticles.length === 0 ? (
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-10 text-center text-sm text-[#64746B]">
          Nenhum artigo encontrado neste filtro. Salve conteúdos como favoritos para acessá-los rapidamente aqui.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredArticles.map((art) => {
            const state = progressMap.get(art.id);
            const isRead = state?.isRead ?? false;
            const isFav = state?.isFavorite ?? false;

            return (
              <div
                key={art.id}
                className="bg-white border border-[#E4E8E5] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#B9C4BC] transition-colors"
              >
                <div>
                  {art.imageUrl && !failedImages[art.id] ? (
                    <div className="h-40 w-full overflow-hidden bg-[#EFF2F0]">
                      <img
                        src={art.imageUrl}
                        alt={art.title}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedImages((prev) => ({ ...prev, [art.id]: true }))}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="h-24 w-full bg-gradient-to-br from-[#EEF3F0] to-[#F7F8F7] border-b border-[#E4E8E5] px-5 flex items-center justify-between">
                      <span className="text-xs font-medium text-[#14452F]">{art.category}</span>
                      <BookOpen className="w-5 h-5 text-[#2E7D5B]/70" />
                    </div>
                  )}

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-[#64746B]">
                      <span>{art.category}</span>
                      <span className="inline-flex items-center gap-1 whitespace-nowrap">
                        <Clock className="w-3 h-3" />
                        {art.readTimeMin} min
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-[#132019] leading-snug">
                      {art.title}
                    </h3>
                    <p className="text-xs text-[#4D5E55] leading-relaxed line-clamp-3">
                      {art.summary}
                    </p>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-[#F0F3F1] flex items-center justify-between">
                  <button
                    onClick={() => openArticle(art)}
                    className="text-xs font-semibold text-[#14452F] hover:underline cursor-pointer"
                  >
                    {isRead ? 'Reler conteúdo' : 'Ler artigo'}
                  </button>

                  <div className="flex items-center gap-2">
                    {isRead && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2E7D5B]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Lido
                      </span>
                    )}
                    <button
                      onClick={() => toggleFavorite(art)}
                      className="p-1 text-[#64746B] hover:text-[#14452F] cursor-pointer"
                      title={isFav ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
                    >
                      <Bookmark className={`w-4 h-4 ${isFav ? 'fill-[#14452F] text-[#14452F]' : ''}`} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
