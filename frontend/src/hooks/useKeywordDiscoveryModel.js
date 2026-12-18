import { useState } from 'react';
import { buildCoverPrompt, previousMonth } from '../utils/keywordDiscovery';

function createInitialState() {
  const latest = previousMonth();
  return {
    filters: { latest, monthInput: latest, month: latest, query: '', sort: 'rank', limit: 20 },
    selection: { items: [], activeWord: '', notice: '', titleFocusRequest: 0 },
    draft: { book: { TITLE: '', AUTHOR_NM: '', CONTENT: '', GENRE: '' }, genreName: '', image: '' },
    prompt: { text: '', isOpen: false, copyMessage: '' },
    generator: { seed: null, session: 0 },
  };
}

function preparePrompt(state) {
  const { book, genreName } = state.draft;
  if (!book.TITLE.trim() || !book.CONTENT.trim() || !book.GENRE) {
    return { ...state, selection: { ...state.selection,
      notice: '내 책의 제목·장르·내용을 먼저 입력해 주세요. 선택한 키워드는 담아두었어요.',
      titleFocusRequest: state.selection.titleFocusRequest + 1,
    } };
  }
  if (!state.selection.items.length) {
    return { ...state, selection: { ...state.selection, notice: '표지에 담을 키워드를 선택해 주세요.' } };
  }
  return { ...state, prompt: {
    text: buildCoverPrompt(book, state.selection.items, genreName), isOpen: true, copyMessage: '',
  } };
}

export function useKeywordDiscoveryModel() {
  const [state, setState] = useState(createInitialState);
  const actions = {
    updateFilters: patch => setState(previous => ({ ...previous, filters: { ...previous.filters, ...patch } })),
    applyFilters: () => setState(previous => ({ ...previous, filters: {
      ...previous.filters, month: previous.filters.monthInput, limit: 20,
    } })),
    resetFilters: () => setState(previous => ({ ...previous, filters: {
      ...previous.filters, monthInput: previous.filters.latest, month: previous.filters.latest,
      query: '', sort: 'rank', limit: 20,
    } })),
    showMore: () => setState(previous => ({ ...previous, filters: { ...previous.filters, limit: previous.filters.limit + 20 } })),
    showRelated: keyword => setState(previous => ({ ...previous, selection: { ...previous.selection, activeWord: keyword.word } })),
    selectKeyword: keyword => setState(previous => {
      const existing = previous.selection.items.some(item => item.word === keyword.word);
      const selection = { ...previous.selection, activeWord: keyword.word, notice: '' };
      if (!existing && selection.items.length >= 5) {
        return { ...previous, selection: { ...selection, notice: '키워드는 최대 5개까지 담을 수 있어요.' } };
      }
      if (!existing) selection.items = [...selection.items, {
        word: keyword.word, rank: keyword.rank, weight: keyword.weight, month: keyword.month,
      }];
      return preparePrompt({ ...previous, selection });
    }),
    removeKeyword: keyword => setState(previous => ({ ...previous, selection: {
      ...previous.selection, items: previous.selection.items.filter(item => item.word !== keyword.word), notice: '',
    } })),
    clearKeywords: () => setState(previous => ({ ...previous, selection: { ...previous.selection, items: [], notice: '' } })),
    updateDraft: patch => setState(previous => ({ ...previous,
      draft: { ...previous.draft, ...patch, book: { ...previous.draft.book, ...patch.book } },
      selection: { ...previous.selection, notice: '' },
    })),
    openPrompt: () => setState(previous => preparePrompt(previous)),
    updatePrompt: patch => setState(previous => ({ ...previous, prompt: { ...previous.prompt, ...patch } })),
    closePrompt: () => setState(previous => ({ ...previous, prompt: { ...previous.prompt, isOpen: false } })),
    startGenerator: () => setState(previous => ({ ...previous,
      prompt: { ...previous.prompt, isOpen: false },
      generator: { session: previous.generator.session + 1, seed: {
        book: { ...previous.draft.book, COVER_IMAGE_URL: previous.draft.image },
        keywords: previous.selection.items.map(item => item.word), prompt: previous.prompt.text,
      } },
    })),
  };
  return { state, actions };
}
