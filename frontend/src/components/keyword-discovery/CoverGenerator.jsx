import ImgGeneratorTab from '../ImgGeneratorTab';

export default function CoverGenerator({ model }) {
  const { generator } = model.state;
  const { actions } = model;
  if (!generator.seed) return null;
  return <div className="kd-generator-launcher">
    <ImgGeneratorTab key={generator.session} openSignal={generator.session}
      book={generator.seed.book} initialKeywords={generator.seed.keywords} initialRequest={generator.seed.prompt}
      label="AI 표지 생성 다시 열기" onApply={image => actions.updateDraft({ image })} />
  </div>;
}
