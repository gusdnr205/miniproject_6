import { useKeywordDiscoveryModel } from '../hooks/useKeywordDiscoveryModel';
import BestsellerSection from '../components/keyword-discovery/BestsellerSection';
import DiscoveryFilters from '../components/keyword-discovery/DiscoveryFilters';
import KeywordRanking from '../components/keyword-discovery/KeywordRanking';
// import RelatedBooks from '../components/keyword-discovery/RelatedBooks';
import CoverDraftPanel from '../components/keyword-discovery/CoverDraftPanel';
import PromptDialog from '../components/keyword-discovery/PromptDialog';
import CoverGenerator from '../components/keyword-discovery/CoverGenerator';
import '../styles/ImgGenerator.css';
import '../styles/KeywordDiscoveryPage.css';

export default function KeywordDiscoveryPage() {
  const model = useKeywordDiscoveryModel();
  return <main className="kd-page">
      <BestsellerSection />
      <section className="kd-intro">
        <h2>독자의 관심을, <em>내 표지의 키워드로.</em></h2>
        <p>이달의 관심 키워드에서 내 이야기에 어울리는 말을 찾아보세요.<br />
          선택한 키워드를 내 책의 표지 생성 프롬프트로 연결할 수 있어요.</p>
      </section>
      <DiscoveryFilters model={model} />
      <div className="kd-workspace">
        <div>
          <KeywordRanking model={model} />
          {/* <RelatedBooks model={model} /> */}
        </div>
        <CoverDraftPanel model={model} />
      </div>
      <PromptDialog model={model} />
      <CoverGenerator model={model} />
  </main>;
}
