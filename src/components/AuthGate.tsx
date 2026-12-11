import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowRight, ShieldCheck, BookOpen, PieChart, Target } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';

export function AuthGate() {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível concluir o login.';
      if (msg.includes('popup-closed-by-user')) {
        setErrorMsg('A janela de autenticação foi fechada antes da conclusão.');
      } else {
        setErrorMsg('Falha ao autenticar com a conta Google. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F7] flex flex-col">
      <header className="w-full border-b border-[#E4E8E5] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <span className="text-xl font-bold tracking-tight text-[#14452F] whitespace-nowrap shrink-0">
            Verda
          </span>
          <nav className="hidden md:flex items-center gap-6 text-sm text-[#4D5E55]">
            <a href="#visao" className="hover:text-[#14452F] transition-colors whitespace-nowrap shrink-0">
              Visão Geral
            </a>
            <a href="#planejamento" className="hover:text-[#14452F] transition-colors whitespace-nowrap shrink-0">
              Planejamento
            </a>
            <a href="#educacao" className="hover:text-[#14452F] transition-colors whitespace-nowrap shrink-0">
              Educação
            </a>
            <a href="#seguranca" className="hover:text-[#14452F] transition-colors whitespace-nowrap shrink-0">
              Privacidade
            </a>
          </nav>
          <button
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium bg-[#14452F] text-white rounded-lg hover:bg-[#0F3524] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? 'Conectando...' : 'Entrar'}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-[#E4E8E5] rounded-2xl p-8 lg:p-10">
          <div>
            <p className="text-xs font-medium text-[#2E7D5B] mb-3">
              Controle financeiro pessoal · Clareza e planejamento
            </p>
            <h1 className="text-3xl lg:text-4xl font-bold text-[#132019] tracking-tight leading-tight text-balance mb-4">
              Entenda seu dinheiro, organize suas escolhas e construa seu futuro financeiro.
            </h1>
            <p className="text-base text-[#4D5E55] leading-relaxed mb-8 max-w-xl">
              Acompanhe receitas e despesas com simplicidade, crie métodos de planejamento sob medida,
              simule seus objetivos de investimento e estude educação financeira em um único lugar.
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="mb-6 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
              >
                {errorMsg}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-8">
              <button
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3 bg-[#14452F] text-white text-sm font-medium rounded-lg hover:bg-[#0F3524] transition-colors disabled:opacity-60 cursor-pointer"
              >
                <span>{loading ? 'Autenticando...' : 'Entrar ou criar conta com Google'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div id="seguranca" className="pt-6 border-t border-[#E4E8E5] grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <div className="flex items-center gap-1.5 font-medium text-[#132019] mb-1">
                <ShieldCheck className="w-4 h-4 text-[#2E7D5B]" />
                <span>Dados isolados</span>
              </div>
              <p className="text-xs text-[#64746B]">
                Cada usuário visualiza exclusivamente seus próprios registros.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-medium text-[#132019] mb-1">
                <PieChart className="w-4 h-4 text-[#2E7D5B]" />
                <span>Metas e orçamento</span>
              </div>
              <p className="text-xs text-[#64746B]">
                Modelos por porcentagem ou valores fixos com alertas claros.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-medium text-[#132019] mb-1">
                <BookOpen className="w-4 h-4 text-[#2E7D5B]" />
                <span>Biblioteca prática</span>
              </div>
              <p className="text-xs text-[#64746B]">
                Guias objetivos para aprender sem jargões complicados.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col gap-6">
          <div className="relative flex-1 min-h-[280px] rounded-2xl overflow-hidden border border-[#E4E8E5] bg-[#E7ECE8]">
            {!imgFailed ? (
              <img
                src="/src/assets/images/auth_editorial_desk_1797012549654.jpg"
                alt="Mesa minimalista com caderno financeiro verde-escuro e caneta"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#E7F2EC] to-[#F7F8F7]">
                <Target className="w-10 h-10 text-[#14452F] mb-3" />
                <p className="text-sm font-medium text-[#132019]">Organização, segurança e clareza financeira</p>
              </div>
            )}
          </div>

          <div id="visao" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div id="planejamento" className="bg-white border border-[#E4E8E5] rounded-xl p-4">
              <p className="text-xs text-[#64746B] mb-1">Planejamento</p>
              <p className="text-sm font-semibold text-[#132019]">50 / 30 / 20 ou Fixo</p>
            </div>
            <div className="bg-white border border-[#E4E8E5] rounded-xl p-4">
              <p className="text-xs text-[#64746B] mb-1">Investimentos</p>
              <p className="text-sm font-semibold text-[#132019]">Objetivos e Simulador</p>
            </div>
            <div id="educacao" className="bg-white border border-[#E4E8E5] rounded-xl p-4">
              <p className="text-xs text-[#64746B] mb-1">Relatórios</p>
              <p className="text-sm font-semibold text-[#132019]">Exportação PDF e CSV</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
