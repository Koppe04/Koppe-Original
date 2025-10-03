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

let deck = [];
let flippedCards = [];
let matchedPairs = 0;
let playerScores = [0, 0];
let currentPlayer = 0;
let boardLocked = false;

startButton.addEventListener('click', startGame);

function startGame() {
  resetState();
  deck = buildDeck();
  shuffle(deck);
  renderCards(deck);
  updateScores();
  updateTurnIndicator();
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
  if (boardLocked) {
    return;
  }

  if (cardElement.classList.contains('is-flipped') || cardElement.classList.contains('is-matched')) {
    return;
  }

  flipCard(cardElement);
  flippedCards.push(cardElement);

  if (flippedCards.length === 2) {
    boardLocked = true;
    setTimeout(checkForMatch, 600);
  }
}

function flipCard(cardElement) {
  cardElement.classList.add('is-flipped');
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
  currentPlayer = currentPlayer === 0 ? 1 : 0;
  updateTurnIndicator();
}

function updateScores() {
  playerOneScore.textContent = `Player 1: ${playerScores[0]}`;
  playerTwoScore.textContent = `Player 2: ${playerScores[1]}`;
}

function updateTurnIndicator() {
  turnIndicator.textContent = `Current Turn: Player ${currentPlayer + 1}`;
}

function announceScore(pointsEarned) {
  const remainingPairs = totalPairs - matchedPairs;
  const pointsLabel = pointsEarned === 2 ? '2ポイント (ボーナス)' : '1ポイント';
  resultMessage.textContent = `Player ${currentPlayer + 1} がペアを獲得: ${pointsLabel}！ 残りペア: ${remainingPairs}`;
}

function endGame() {
  const [p1, p2] = playerScores;
  let message = '';
  if (p1 > p2) {
    message = 'Player 1 の勝利！';
  } else if (p2 > p1) {
    message = 'Player 2 の勝利！';
  } else {
    message = '引き分けです。';
  }

  resultMessage.textContent = `${message} スコア: ${p1} - ${p2}`;
  startButton.textContent = 'もう一度スタート';
  startButton.disabled = false;
  boardLocked = true;
}
