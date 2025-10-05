const startButton = document.getElementById('startButton');
const cardBoard = document.getElementById('cardBoard');
const playerOneScore = document.getElementById('playerOneScore');
const playerTwoScore = document.getElementById('playerTwoScore');
const turnIndicator = document.getElementById('turnIndicator');
const resultMessage = document.getElementById('resultMessage');

const suits = ['S', 'H', 'D', 'C'];
const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const suitEntities = {
  S: '&spades;',
  H: '&hearts;',
  D: '&diams;',
  C: '&clubs;'
};
const totalPairs = 26;
const HUMAN_PLAYER_INDEX = 0;
const COMPUTER_PLAYER_INDEX = 1;
const PLAYER_LABELS = ['あなた', 'CPU'];
const COMPUTER_MEMORY_LIMIT = 4;
const COMPUTER_REMEMBER_RATE = 0.6;
const COMPUTER_KNOWN_PAIR_USE_RATE = 0.5;
const COMPUTER_SECOND_MATCH_RATE = 0.6;

let deck = [];
let flippedCards = [];
let matchedPairs = 0;
let playerScores = [0, 0];
let currentPlayer = 0;
let boardLocked = false;
let computerMemory = new Map();
let computerTurnTimeoutId = null;
let computerMemoryOrder = [];

startButton.addEventListener('click', startGame);

function startGame() {
  resetState();
  deck = buildDeck();
  shuffle(deck);
  renderCards(deck);
  updateScores();
  updateTurnIndicator();
  scheduleComputerTurn();
  resultMessage.textContent = '';
  startButton.textContent = 'ゲーム中…';
  startButton.disabled = true;
}

function resetState() {
  flippedCards = [];
  matchedPairs = 0;
  playerScores = [0, 0];
  currentPlayer = 0;
  boardLocked = false;
  computerMemory = new Map();
  computerMemoryOrder = [];
  if (computerTurnTimeoutId !== null) {
    clearTimeout(computerTurnTimeoutId);
    computerTurnTimeoutId = null;
  }
  cardBoard.innerHTML = '';
}

function buildDeck() {
  const cards = [];
  for (const rank of ranks) {
    for (const suit of suits) {
      cards.push({
        id: `${rank}${suit}`,
        rank,
        suit,
        label: `${rank}${suit}`
      });
    }
  }
  return cards;
}

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

function renderCards(cards) {
  const fragment = document.createDocumentFragment();

  cards.forEach((card) => {
    const cardElement = document.createElement('div');
    cardElement.className = 'card';
    cardElement.dataset.rank = card.rank;
    cardElement.dataset.suit = card.suit;
    cardElement.dataset.id = card.id;
    cardElement.setAttribute('role', 'button');
    cardElement.setAttribute('aria-label', `${card.rank}のカード`);
    cardElement.tabIndex = 0;

    const inner = document.createElement('div');
    inner.className = 'card__inner';

    const back = document.createElement('div');
    back.className = 'card__face card__face--back';

    const front = document.createElement('div');
    front.className = 'card__face card__face--front';
    front.innerHTML = `${card.rank}${suitEntities[card.suit]}`;

    inner.appendChild(back);
    inner.appendChild(front);
    cardElement.appendChild(inner);

    cardElement.addEventListener('click', () => handleCardClick(cardElement));
    cardElement.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleCardClick(cardElement);
      }
    });

    fragment.appendChild(cardElement);
  });

  cardBoard.appendChild(fragment);
}

function handleCardClick(cardElement) {
  if (isComputerTurn()) {
    return;
  }

  attemptFlip(cardElement);
}

function flipCard(cardElement) {
  cardElement.classList.add('is-flipped');
}

function attemptFlip(cardElement) {
  if (boardLocked) {
    return false;
  }

  if (cardElement.classList.contains('is-flipped') || cardElement.classList.contains('is-matched')) {
    return false;
  }

  flipCard(cardElement);
  rememberCard(cardElement);
  flippedCards.push(cardElement);

  if (flippedCards.length === 2) {
    boardLocked = true;
    setTimeout(checkForMatch, 600);
  }

  return true;
}

function rememberCard(cardElement) {
  const rank = cardElement.dataset.rank;
  const id = cardElement.dataset.id;

  if (!rank || !id) {
    return;
  }

  removeFromMemoryEntry(rank, id);

  if (Math.random() > COMPUTER_REMEMBER_RATE) {
    return;
  }

  if (!computerMemory.has(rank)) {
    computerMemory.set(rank, new Map());
  }

  computerMemory.get(rank).set(id, cardElement);

  const key = `${rank}:${id}`;
  computerMemoryOrder.push(key);

  while (computerMemoryOrder.length > COMPUTER_MEMORY_LIMIT) {
    const oldestKey = computerMemoryOrder.shift();
    if (!oldestKey) {
      break;
    }
    const [oldRank, oldId] = oldestKey.split(':');
    removeFromMemoryEntry(oldRank, oldId, false);
  }
}

function forgetCard(cardElement) {
  const rank = cardElement.dataset.rank;
  const id = cardElement.dataset.id;

  if (!rank || !id) {
    return;
  }

  removeFromMemoryEntry(rank, id);
}

function removeFromMemoryEntry(rank, id, removeFromOrder = true) {
  const rankMemory = computerMemory.get(rank);
  if (rankMemory) {
    rankMemory.delete(id);
    if (rankMemory.size === 0) {
      computerMemory.delete(rank);
    }
  }

  if (!removeFromOrder) {
    return;
  }

  const key = `${rank}:${id}`;
  const index = computerMemoryOrder.indexOf(key);
  if (index !== -1) {
    computerMemoryOrder.splice(index, 1);
  }
}

function checkForMatch() {
  if (flippedCards.length !== 2) {
    boardLocked = false;
    return;
  }

  const [firstCard, secondCard] = flippedCards;
  const isMatch = firstCard.dataset.rank === secondCard.dataset.rank && firstCard.dataset.id !== secondCard.dataset.id;

  if (isMatch) {
    handleMatch(firstCard, secondCard);
  } else {
    handleMismatch(firstCard, secondCard);
  }
}

function handleMatch(firstCard, secondCard) {
  firstCard.classList.add('is-matched');
  secondCard.classList.add('is-matched');
  firstCard.setAttribute('aria-disabled', 'true');
  secondCard.setAttribute('aria-disabled', 'true');
  forgetCard(firstCard);
  forgetCard(secondCard);

  const pairsFoundAfter = matchedPairs + 1;
  const isBonusPair = pairsFoundAfter > (totalPairs - 5);
  const pointsEarned = isBonusPair ? 2 : 1;

  matchedPairs += 1;
  playerScores[currentPlayer] += pointsEarned;
  updateScores();
  announceScore(pointsEarned);

  flippedCards = [];
  boardLocked = false;

  if (matchedPairs === totalPairs) {
    endGame();
    return;
  }

  // Player retains the turn on a successful match.
  scheduleComputerTurn();
}

function handleMismatch(firstCard, secondCard) {
  setTimeout(() => {
    firstCard.classList.remove('is-flipped');
    secondCard.classList.remove('is-flipped');
    flippedCards = [];
    switchTurn();
    boardLocked = false;
  }, 700);
}

function switchTurn() {
  currentPlayer = currentPlayer === HUMAN_PLAYER_INDEX ? COMPUTER_PLAYER_INDEX : HUMAN_PLAYER_INDEX;
  updateTurnIndicator();
  scheduleComputerTurn();
}

function updateScores() {
  playerOneScore.textContent = `あなた: ${playerScores[HUMAN_PLAYER_INDEX]}`;
  playerTwoScore.textContent = `CPU: ${playerScores[COMPUTER_PLAYER_INDEX]}`;
}

function updateTurnIndicator() {
  turnIndicator.textContent = `現在のターン: ${PLAYER_LABELS[currentPlayer]}`;
}

function announceScore(pointsEarned) {
  const remainingPairs = totalPairs - matchedPairs;
  const pointsLabel = pointsEarned === 2 ? '2ポイント (ボーナス)' : '1ポイント';
  resultMessage.textContent = `${PLAYER_LABELS[currentPlayer]}がペアを獲得: ${pointsLabel}！ 残りペア: ${remainingPairs}`;
}

function findKnownPair() {
  for (const rankMemory of computerMemory.values()) {
    const available = Array.from(rankMemory.values()).filter((card) => !card.classList.contains('is-matched') && !card.classList.contains('is-flipped'));
    if (available.length >= 2) {
      return available.slice(0, 2);
    }
  }

  return null;
}

function findMatchForCard(cardElement) {
  const rankMemory = computerMemory.get(cardElement.dataset.rank);
  if (!rankMemory) {
    return null;
  }

  for (const [id, card] of rankMemory.entries()) {
    if (id !== cardElement.dataset.id && !card.classList.contains('is-matched') && !card.classList.contains('is-flipped')) {
      return card;
    }
  }

  return null;
}

function getRandomCardCandidate(excludeIds = []) {
  const excludeSet = new Set(excludeIds);
  const candidates = Array.from(cardBoard.querySelectorAll('.card')).filter((card) => {
    return !card.classList.contains('is-matched') && !card.classList.contains('is-flipped') && !excludeSet.has(card.dataset.id);
  });

  if (candidates.length === 0) {
    return null;
  }

  const randomIndex = Math.floor(Math.random() * candidates.length);
  return candidates[randomIndex];
}

function scheduleComputerTurn(delay = 900) {
  if (!isComputerTurn() || matchedPairs === totalPairs) {
    return;
  }

  if (computerTurnTimeoutId !== null) {
    clearTimeout(computerTurnTimeoutId);
  }

  computerTurnTimeoutId = setTimeout(() => {
    computerTurnTimeoutId = null;

    if (!isComputerTurn() || matchedPairs === totalPairs) {
      return;
    }

    if (boardLocked || flippedCards.length !== 0) {
      scheduleComputerTurn(400);
      return;
    }

    computerTakeTurn();
  }, delay);
}

function computerTakeTurn() {
  if (!isComputerTurn()) {
    return;
  }

  if (boardLocked || flippedCards.length !== 0) {
    scheduleComputerTurn(400);
    return;
  }

  const knownPair = findKnownPair();
  const useKnownPair = knownPair && Math.random() < COMPUTER_KNOWN_PAIR_USE_RATE;
  const firstChoice = useKnownPair ? knownPair[0] : getRandomCardCandidate();

  if (!firstChoice) {
    return;
  }

  const flipped = attemptFlip(firstChoice);

  if (!flipped) {
    scheduleComputerTurn(400);
    return;
  }

  setTimeout(() => {
    if (!isComputerTurn()) {
      return;
    }

    const matchForFirst = findMatchForCard(firstChoice);
    const useMatch = matchForFirst && Math.random() < COMPUTER_SECOND_MATCH_RATE;
    let secondChoice = useMatch ? matchForFirst : null;

    if (!secondChoice && useKnownPair && knownPair) {
      secondChoice = knownPair.find((card) => {
        return card.dataset.id !== firstChoice.dataset.id && !card.classList.contains('is-matched') && !card.classList.contains('is-flipped');
      }) || null;
    }

    if (!secondChoice) {
      secondChoice = getRandomCardCandidate([firstChoice.dataset.id]);
    }

    if (!secondChoice) {
      scheduleComputerTurn(400);
      return;
    }

    const secondFlipped = attemptFlip(secondChoice);

    if (!secondFlipped) {
      scheduleComputerTurn(400);
    }
  }, 800);
}

function isComputerTurn() {
  return currentPlayer === COMPUTER_PLAYER_INDEX;
}

function endGame() {
  const [p1, p2] = playerScores;
  let message = '';
  if (p1 > p2) {
    message = 'あなたの勝利！';
  } else if (p2 > p1) {
    message = 'CPUの勝利！';
  } else {
    message = '引き分けです。';
  }

  resultMessage.textContent = `${message} スコア: ${p1} - ${p2}`;
  startButton.textContent = 'もう一度スタート';
  startButton.disabled = false;
  boardLocked = true;
}
