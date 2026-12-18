// 위치: src/components/GenrePicker.jsx
// 역할: 주요 장르 3개 고르기 (회원가입·마이페이지 공용)
// - value: [장르ID, 장르ID, 장르ID] (고르지 않은 칸은 '')
// - 다른 칸에서 이미 고른 장르는 선택지에서 비활성화 → 중복 선택 불가
// - genres: GET /genre 결과 [{ ID, GENRE_NM }]

export default function GenrePicker({ genres, value, onChange, idPrefix = 'genre', invalid = false }) {
  const change = (index, next) => {
    const copy = [...value];
    copy[index] = next === '' ? '' : Number(next);
    onChange(copy);
  };

  return (
    <div className="genre-picker">
      {[0, 1, 2].map((index) => (
        <select
          key={index}
          id={`${idPrefix}-${index}`}
          className="login-input"
          value={value[index] ?? ''}
          onChange={(e) => change(index, e.target.value)}
          aria-label={`주요 장르 ${index + 1}`}
          aria-invalid={invalid}
        >
          <option value="">장르 {index + 1}</option>
          {genres.map((g) => (
            <option
              key={g.ID}
              value={g.ID}
              disabled={value.some((v, i) => i !== index && v === g.ID)}
            >
              {g.GENRE_NM}
            </option>
          ))}
        </select>
      ))}
    </div>
  );
}
