const SAFE_CELLS = new Set([
  '0,2', '1,1', '1,3', '2,0', '2,2', '2,4', '3,1', '3,3', '4,2'
]);

const TARGET_INDEX = 24;
const PATH = [
  { x: 0, y: 2 },
  { x: 0, y: 1 },
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 2, y: 0 },
  { x: 3, y: 0 },
  { x: 4, y: 0 },
  { x: 4, y: 1 },
  { x: 4, y: 2 },
  { x: 4, y: 3 },
  { x: 4, y: 4 },
  { x: 3, y: 4 },
  { x: 2, y: 4 },
  { x: 1, y: 4 },
  { x: 0, y: 4 },
  { x: 0, y: 3 },
  { x: 1, y: 3 },
  { x: 2, y: 3 },
  { x: 3, y: 3 },
  { x: 3, y: 2 },
  { x: 3, y: 1 },
  { x: 2, y: 1 },
  { x: 1, y: 1 },
  { x: 1, y: 2 },
  { x: 2, y: 2 }
];

const BASE_STAGE1 = PATH.slice(0, 16);
const BASE_STAGE2 = PATH.slice(16);

const PLAYERS = [
  { id: 1, color: 'p1', name: 'Player 1', home: 0, rotation: 0 },
  { id: 2, color: 'p2', name: 'Player 2', home: 4, rotation: 1 },
  { id: 3, color: 'p3', name: 'Player 3', home: 8, rotation: 2 },
  { id: 4, color: 'p4', name: 'Player 4', home: 12, rotation: 3 }
];

const PLAYER_TYPE = {
  HUMAN: 'human',
  COMPUTER: 'computer'
};

const DIE_VALUES = [1, 2, 3, 4, 8];

function rotateCell(cell, rotations) {
  const cx = 2;
  const cy = 2;
  let x = cell.x;
  let y = cell.y;

  for (let i = 0; i < rotations; i += 1) {
    const nextX = cx - (y - cy);
    const nextY = cy + (x - cx);
    x = nextX;
    y = nextY;
  }

  return { x, y };
}

function buildPlayerPath(player) {
  const stage1 = [];
  const startIndex = player.home;
  for (let i = 0; i < BASE_STAGE1.length; i += 1) {
    const index = (startIndex + i) % BASE_STAGE1.length;
    stage1.push(BASE_STAGE1[index]);
  }

  const stage2 = BASE_STAGE2.map((cell) => rotateCell(cell, player.rotation));
  return stage1.concat(stage2);
}

function buildPlayerPaths() {
  return getActivePlayers().reduce((acc, player) => {
    acc[player.id] = buildPlayerPath(player);
    return acc;
  }, {});
}

function getPlayerPath(playerId) {
  return state.playerPaths[playerId];
}

function getOutsidePosition(playerId, tokenIndex) {
  const row = tokenIndex * 20 + 10;
  switch (playerId) {
    case 1:
      return { left: `${row}%`, top: '-8%' };
    case 2:
      return { left: '-8%', top: `${row}%` };
    case 3:
      return { left: `${row}%`, top: '108%' };
    case 4:
      return { left: '108%', top: `${row}%` };
    default:
      return { left: '0%', top: '0%' };
  }
}

function placeOutsideToken(token) {
  const pos = getOutsidePosition(token.playerId, token.slot || 0);
  token.element.style.left = pos.left;
  token.element.style.top = pos.top;
  token.element.style.width = '';
  token.element.style.height = '';
  token.position = -1;
  token.outside = true;
  token.reachedTarget = false;
  token.element.classList.add('outside');
  token.element.classList.remove('active');
}

const board = document.getElementById('board');
const boardHint = document.getElementById('boardHint');
const diceFace = document.getElementById('diceFace');
const statusText = document.getElementById('statusText');
const turnBadge = document.getElementById('turnBadge');
const tokenBank = document.getElementById('tokenBank');
const startScreen = document.getElementById('startScreen');
const playerCountSelect = document.getElementById('playerCountSelect');
const cpuCountSelect = document.getElementById('cpuCountSelect');
const startBtn = document.getElementById('startBtn');
const startAIBtn = document.getElementById('startAIBtn');
const newGameBtn = document.getElementById('newGameBtn');
const aiDebug = document.getElementById('aiDebug');

const state = {
  currentPlayer: 0,
  playerCount: 4,
  mode: 'all-human',
  playerTypes: {},
  autoPlay: false,
  tokens: [],
  rolling: false,
  turnBonus: false,
  winner: null,
  playerStatus: {},
  selectedTokenId: null,
  pendingRoll: null
};

function getActivePlayers() {
  if (state.playerCount === 2) {
    // For two-player mode, use opposite starting home boxes (top and bottom)
    return [PLAYERS[0], PLAYERS[2]];
  }

  return PLAYERS.slice(0, state.playerCount);
}

function showStartScreen() {
  startScreen.classList.remove('hidden');
}

function hideStartScreen() {
  startScreen.classList.add('hidden');
}

function buildPlayerStatus() {
  return getActivePlayers().reduce((acc, player) => {
    acc[player.id] = { stage2Unlocked: false, kills: 0, initialEntryUsed: false };
    return acc;
  }, {});
}

function buildPlayerTypes(mode) {
  const types = {};
  getActivePlayers().forEach((player) => {
    if (mode.startsWith('one-human')) {
      types[player.id] = player.id === 1 ? PLAYER_TYPE.HUMAN : PLAYER_TYPE.COMPUTER;
    } else {
      types[player.id] = PLAYER_TYPE.HUMAN;
    }
  });
  return types;
}

function isAIPlayer(playerId) {
  return state.playerTypes[playerId] === PLAYER_TYPE.COMPUTER;
}

function updateAIDebug(messageLines) {
  if (!aiDebug) return;
  if (!messageLines || !messageLines.length) {
    aiDebug.textContent = '';
    return;
  }
  aiDebug.innerHTML = messageLines.map((line) => `<div>${line}</div>`).join('');
}

function initializeGame() {
  state.currentPlayer = 0; // In AI mode, player 1 is the human and always starts first
  state.autoPlay = false;
  state.rolling = false;
  state.turnBonus = false;
  state.winner = null;
  state.selectedTokenId = null;
  state.pendingRoll = null;
  state.playerTypes = buildPlayerTypes(state.mode);
  state.playerStatus = buildPlayerStatus();
  state.playerPaths = buildPlayerPaths();
  turnBadge.textContent = 'Player 1';
  diceFace.textContent = '?';
  updateAIDebug([]);
  buildBoard();
  createTokens();
  hideNewGameButton();
  updateStatus('Game ready. Press Roll Dice to begin.');
  updateRollButtonState();
  updatePlayerLegendTokens();
  queueAIAutoTurn();
}

function buildBoard() {
  board.innerHTML = '';
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      const cell = document.createElement('div');
      cell.className = 'cell' + (SAFE_CELLS.has(`${row},${col}`) ? ' safe' : '');
      const isHome = getActivePlayers().some((p) => PATH[p.home].x === row && PATH[p.home].y === col);
      if (isHome) cell.classList.add('cell-home');
      if (row === 2 && col === 2) cell.classList.add('target-cell');
      cell.dataset.row = row;
      cell.dataset.col = col;
      board.appendChild(cell);
    }
  }
}

function createTokens() {
  state.tokens = [];
  getActivePlayers().forEach((player) => {
    for (let i = 0; i < 4; i += 1) {
      const token = {
        id: `${player.id}-${i}`,
        slot: i,
        playerId: player.id,
        playerName: player.name,
        color: player.color,
        position: -1,
        outside: true,
        reachedTarget: false,
        path: getPlayerPath(player.id)
      };
      state.tokens.push(token);
      const tokenEl = document.createElement('button');
      tokenEl.className = `token ${player.color} outside`;
      tokenEl.dataset.tokenId = token.id;
      tokenEl.type = 'button';
      tokenEl.setAttribute('aria-label', `${player.name} token ${i + 1}`);
      tokenEl.addEventListener('click', () => {
        const currentPlayer = getActivePlayers()[state.currentPlayer];
        if (!currentPlayer || state.winner || state.autoPlay || state.rolling || isAIPlayer(currentPlayer.id)) return;
        if (token.playerId !== currentPlayer.id) {
          updateStatus(`Select a token for ${currentPlayer.name}.`);
          return;
        }

        if (state.pendingRoll !== null) {
          const path = getMovePath(token, state.pendingRoll);
          if (!path.length) {
            updateStatus(`${token.playerName} token ${token.slot + 1} cannot move on ${state.pendingRoll}. Choose another token.`);
            return;
          }
          clearSelectedToken();
          moveTokenWithValue(token, state.pendingRoll);
          return;
        }

        if (state.selectedTokenId === token.id) {
          clearSelectedToken();
          updateStatus(`${token.playerName} token ${token.slot + 1} deselected.`);
        } else {
          setSelectedToken(token.id);
          updateStatus(`${token.playerName} token ${token.slot + 1} selected.`);
        }
        updateRollButtonState();
      });
      board.appendChild(tokenEl);
      token.element = tokenEl;
      placeOutsideToken(token);
    }
  });
  renderTokenBank();
  attachLegendTokenHandlers();
  updateTokenHighlights();
}

function renderTokenBank() {
  tokenBank.innerHTML = '';
  getActivePlayers().forEach((player) => {
    const count = state.tokens.filter((t) => t.playerId === player.id && t.outside).length;
    const status = state.playerStatus[player.id]?.stage2Unlocked ? 'Stage 2 unlocked' : 'Stage 1 only';
    const chip = document.createElement('div');
    chip.className = 'token-chip';
    chip.innerHTML = `<span class="mini-dot ${player.color}"></span> ${player.name}: ${count} outside • ${status}`;
    tokenBank.appendChild(chip);
  });
  updatePlayerLegendTokens();
}

function updatePlayerLegendTokens() {
  const activePlayerIds = new Set(getActivePlayers().map((player) => player.id));
  document.querySelectorAll('.player-row').forEach((row) => {
    const playerId = Number(row.dataset.playerId);
    if (!activePlayerIds.has(playerId)) {
      row.classList.add('hidden');
      return;
    }
    row.classList.remove('hidden');
    const player = PLAYERS.find((p) => p.id === playerId);
    const label = row.querySelector('.player-label');
    if (player) {
      const typeLabel = isAIPlayer(playerId) ? ' (CPU)' : '';
      const dot = label.querySelector('.dot');
      label.textContent = `${player.name}${typeLabel}`;
      if (dot) label.prepend(dot);
    }
    const tokens = Array.from(row.querySelectorAll('.mini-piece'));
    tokens.forEach((tokenEl) => {
      const slot = Number(tokenEl.dataset.tokenSlot);
      const token = state.tokens.find((t) => t.playerId === playerId && t.slot === slot);
      if (!token || token.outside) {
        tokenEl.classList.remove('empty');
      } else {
        tokenEl.classList.add('empty');
      }
    });
  });
}

function getSelectedToken() {
  return state.tokens.find((token) => token.id === state.selectedTokenId) || null;
}

function clearSelectedToken() {
  state.selectedTokenId = null;
  state.tokens.forEach((token) => token.element.classList.remove('selected'));
  updateTokenHighlights();
}

function clearPendingRoll() {
  state.pendingRoll = null;
  updateRollButtonState();
  updateTokenHighlights();
}

function getLegalTokens(playerId, value) {
  return state.tokens
    .filter((token) => token.playerId === playerId && !token.reachedTarget)
    .filter((token) => getMovePath(token, value).length > 0);
}

function setSelectedToken(tokenId) {
  clearSelectedToken();
  const token = state.tokens.find((item) => item.id === tokenId);
  if (!token) return;
  state.selectedTokenId = tokenId;
  token.element.classList.add('selected');
}

function updateSelectedTokenUI() {
  state.tokens.forEach((token) => {
    token.element.classList.toggle('selected', token.id === state.selectedTokenId);
  });
}

function updateTokenHighlights() {
  state.tokens.forEach((token) => {
    token.element.classList.remove('highlight');
    if (state.pendingRoll !== null && token.playerId === getActivePlayers()[state.currentPlayer]?.id) {
      const legalPath = getMovePath(token, state.pendingRoll);
      if (legalPath.length) {
        token.element.classList.add('highlight');
      }
    }
  });
  updateLegendHighlights();
}

function updateLegendHighlights() {
  const activePlayer = getActivePlayers()[state.currentPlayer];
  document.querySelectorAll('.player-row .mini-piece').forEach((piece) => {
    piece.classList.remove('highlight');
    if (!activePlayer || state.pendingRoll === null) return;
    const playerId = Number(piece.closest('.player-row')?.dataset.playerId);
    const slot = Number(piece.dataset.tokenSlot);
    if (playerId !== activePlayer.id) return;
    const token = state.tokens.find((t) => t.playerId === playerId && t.slot === slot);
    if (!token || !token.outside) return;
    const legalPath = getMovePath(token, state.pendingRoll);
    if (legalPath.length) {
      piece.classList.add('highlight');
    }
  });
}

function attachLegendTokenHandlers() {
  document.querySelectorAll('.player-row .mini-piece').forEach((piece) => {
    piece.addEventListener('click', () => {
      const playerId = Number(piece.closest('.player-row')?.dataset.playerId);
      const slot = Number(piece.dataset.tokenSlot);
      const token = state.tokens.find((t) => t.playerId === playerId && t.slot === slot);
      if (!token) return;
      token.element.click();
    });
  });
}

function moveTokenToCell(token, index) {
  const point = token.path[index];
  token.element.style.left = `${(point.y + 0.5) * 20}%`;
  token.element.style.top = `${(point.x + 0.5) * 20}%`;
  token.position = index;
  token.outside = false;
  token.reachedTarget = index === token.path.length - 1;
  token.element.classList.remove('outside');
  token.element.classList.add('active');
}

function getCellTokenOffsets(count) {
  if (count === 1) return [{ x: 0.5, y: 0.5 }];
  if (count === 2) return [{ x: 0.35, y: 0.5 }, { x: 0.65, y: 0.5 }];
  if (count === 3) return [{ x: 0.5, y: 0.35 }, { x: 0.3, y: 0.65 }, { x: 0.7, y: 0.65 }];
  if (count === 4) return [{ x: 0.3, y: 0.3 }, { x: 0.7, y: 0.3 }, { x: 0.3, y: 0.7 }, { x: 0.7, y: 0.7 }];

  const radius = 0.22;
  return Array.from({ length: count }, (_, index) => {
    const angle = (Math.PI * 2 * index) / count;
    return {
      x: 0.5 + Math.cos(angle) * radius,
      y: 0.5 + Math.sin(angle) * radius
    };
  });
}

function layoutBoardTokens() {
  const cells = {};
  state.tokens.forEach((token) => {
    if (token.outside || token.position < 0) return;
    const coord = token.path[token.position];
    const key = getCellKey(coord);
    if (!cells[key]) cells[key] = [];
    cells[key].push(token);
  });

  Object.values(cells).forEach((tokens) => {
    const offsets = getCellTokenOffsets(tokens.length);
    tokens.forEach((token, index) => {
      const point = token.path[token.position];
      const offset = offsets[index % offsets.length];
      token.element.style.left = `${(point.y + offset.y) * 20}%`;
      token.element.style.top = `${(point.x + offset.x) * 20}%`;
      const size = Math.max(10, 18 - (tokens.length - 1) * 2);
      token.element.style.width = `${size}px`;
      token.element.style.height = `${size}px`;
    });
  });

  state.tokens.filter((token) => token.outside).forEach((token) => {
    token.element.style.width = '';
    token.element.style.height = '';
  });
}

function killToken(token) {
  placeOutsideToken(token);
  layoutBoardTokens();
}

function getPlayerStatus(playerId) {
  return state.playerStatus[playerId];
}

function hasLegalMove(playerId, value) {
  const selectedToken = getSelectedToken();
  if (selectedToken && selectedToken.playerId === playerId) {
    return getMovePath(selectedToken, value).length > 0;
  }

  const tokens = state.tokens.filter((token) => token.playerId === playerId && !token.reachedTarget);
  return tokens.some((token) => getMovePath(token, value).length > 0);
}

function getMovePath(token, value) {
  const path = [];
  if (token.outside) {
    if (value === 4) {
      path.push(0);
    }
    return path;
  }

  const status = getPlayerStatus(token.playerId);
  const endIndex = token.path.length - 1;
  let currentIndex = token.position;

  if (status.stage2Unlocked) {
    if (currentIndex + value > endIndex) {
      return [];
    }
    for (let step = 1; step <= value; step += 1) {
      path.push(currentIndex + step);
    }
    return path;
  }

  for (let step = 0; step < value; step += 1) {
    currentIndex = (currentIndex + 1) % 16;
    path.push(currentIndex);
  }

  return path;
}

function findTokenForMove(playerId, value) {
  const selectedToken = getSelectedToken();
  if (selectedToken && selectedToken.playerId === playerId) {
    return getMovePath(selectedToken, value).length > 0 ? selectedToken : null;
  }

  const legalTokens = getLegalTokens(playerId, value);
  if (!legalTokens.length) return null;
  return legalTokens[0];
}

function moveTokenWithValue(token, value) {
  const path = getMovePath(token, value);
  if (!path.length) {
    clearPendingRoll();
    nextPlayer();
    return;
  }

  const player = getActivePlayers()[state.currentPlayer];
  const playerTokensOutside = state.tokens.filter((t) => t.playerId === player.id && t.outside);
  const isInitialFourEntry = value === 4 && playerTokensOutside.length === 4 && !state.playerStatus[player.id].initialEntryUsed;

  if (isInitialFourEntry) {
    state.playerStatus[player.id].initialEntryUsed = true;
    playerTokensOutside.forEach((tokensToEnter) => {
      moveTokenToCell(tokensToEnter, 0);
    });
    state.rolling = false;
    clearPendingRoll();
    layoutBoardTokens();
    updateStatus(`${player.name} rolled 4 and all four pieces entered the board! ${player.name} gets another turn.`);
    renderTokenBank();
    updateRollButtonState();
    if (state.autoPlay) {
      setTimeout(autoPlayLoop, 850);
    }
    queueAIAutoTurn();
    return;
  }

  state.rolling = true;
  animateToken(token, path, () => {
    state.rolling = false;
    clearPendingRoll();
    const finalIndex = path[path.length - 1];
    const finalCoord = token.path[finalIndex];
    const capture = resolveCaptureAt(finalCoord, player.id);

    if (capture) {
      layoutBoardTokens();
      state.playerStatus[player.id].stage2Unlocked = true;
      updateStatus(
        `${player.name} captured ${capture.playerName} at ${finalCoord.x},${finalCoord.y}! ${player.name} gets another turn.`
      );
      renderTokenBank();
      if (checkWinner(player.id)) {
        declareWinner(player);
        return;
      }
      updateRollButtonState();
      if (state.autoPlay) {
        setTimeout(autoPlayLoop, 850);
      }
      queueAIAutoTurn();
      return;
    }

    if (token.reachedTarget) {
      updateStatus(`${player.name} moved into the center and now has ${state.tokens.filter((t) => t.playerId === player.id && t.reachedTarget).length}/4 tokens at target. ${player.name} gets another turn.`);
    } else {
      updateStatus(`${player.name} moved to ${finalCoord.x},${finalCoord.y}.`);
    }

    renderTokenBank();
    layoutBoardTokens();

    if (checkWinner(player.id)) {
      declareWinner(player);
      return;
    }

    if (token.reachedTarget) {
      updateRollButtonState();
      if (state.autoPlay) {
        setTimeout(autoPlayLoop, 850);
      }
      queueAIAutoTurn();
      return;
    }

    if (value === 4) {
      updateStatus(`${player.name} rolled 4 and gets another turn.`);
      updateRollButtonState();
      if (state.autoPlay) {
        setTimeout(autoPlayLoop, 850);
      }
      queueAIAutoTurn();
      return;
    }

    nextPlayer();
    if (state.autoPlay) {
      setTimeout(autoPlayLoop, 850);
    }
  });
}

function getEnemyTokenAt(coord, currentPlayerId) {
  return state.tokens.find((token) => {
    if (token.outside || token.playerId === currentPlayerId) return false;
    const tokenCoord = token.path[token.position];
    return tokenCoord && tokenCoord.x === coord.x && tokenCoord.y === coord.y;
  });
}

function canEnemyCaptureCoord(coord, defenderPlayerId) {
  if (isSafeCell(coord)) return false;
  return state.tokens.some((token) => {
    if (token.outside || token.playerId === defenderPlayerId || token.reachedTarget) return false;
    for (const value of DIE_VALUES) {
      const path = getMovePath(token, value);
      if (!path.length) continue;
      const endCoord = token.path[path[path.length - 1]];
      if (endCoord.x === coord.x && endCoord.y === coord.y) {
        return true;
      }
    }
    return false;
  });
}

function isTokenThreatened(token) {
  if (token.outside || token.reachedTarget) return false;
  const coord = token.path[token.position];
  if (isSafeCell(coord)) return false;
  return canEnemyCaptureCoord(coord, token.playerId);
}

function getDistanceToTarget(token, positionIndex) {
  if (token.outside) return token.path.length;
  return token.path.length - 1 - positionIndex;
}

function getNearbyEnemyCount(coord, playerId) {
  return state.tokens.filter((token) => {
    if (token.playerId === playerId || token.outside || token.reachedTarget) return false;
    const enemyCoord = token.path[token.position];
    const distance = Math.abs(enemyCoord.x - coord.x) + Math.abs(enemyCoord.y - coord.y);
    return distance <= 2;
  }).length;
}

function evaluateAIMove(player, token, value) {
  const path = getMovePath(token, value);
  if (!path.length) return null;
  const endIndex = path[path.length - 1];
  const endCoord = token.path[endIndex];
  let score = 0;
  const reasons = [];

  const captureTarget = getEnemyTokenAt(endCoord, player.id);
  if (captureTarget && !isSafeCell(endCoord)) {
    score += 120;
    reasons.push('captured opponent (+120)');
  }

  if (token.outside && value === 4) {
    score += 45;
    reasons.push('entered a piece from home (+45)');
  }

  if (isTokenThreatened(token)) {
    if (isSafeCell(endCoord) || !canEnemyCaptureCoord(endCoord, player.id)) {
      score += 85;
      reasons.push('moved threatened piece to safety (+85)');
    } else {
      score += 22;
      reasons.push('moved threatened piece (+22)');
    }
  }

  const distanceBefore = getDistanceToTarget(token, token.position);
  const distanceAfter = getDistanceToTarget(token, endIndex);
  const distanceGain = distanceBefore - distanceAfter;
  if (distanceGain > 0) {
    const distanceScore = Math.min(36, distanceGain * 12);
    score += distanceScore;
    reasons.push(`moved closer to finish (+${distanceScore})`);
  }

  if (isSafeCell(endCoord)) {
    score += 24;
    reasons.push('moved to a safe zone (+24)');
  }

  const nearbyEnemies = getNearbyEnemyCount(endCoord, player.id);
  if (nearbyEnemies > 0 && !captureTarget) {
    score += 18;
    reasons.push('occupied a strategic position (+18)');
  }

  if (!isSafeCell(endCoord) && canEnemyCaptureCoord(endCoord, player.id)) {
    score -= 55;
    reasons.push('risk of capture (-55)');
  }

  if (token.outside && !state.playerStatus[player.id].initialEntryUsed && value === 4) {
    score += 12;
    reasons.push('benefit from large entry move (+12)');
  }

  const activePieces = state.tokens.filter((t) => t.playerId === player.id && !t.outside && !t.reachedTarget).length;
  score += activePieces * 3;

  return { token, score, reasons, endCoord };
}

function selectBestAIMove(player, value) {
  const legalTokens = getLegalTokens(player.id, value);
  const evaluated = legalTokens
    .map((token) => evaluateAIMove(player, token, value))
    .filter(Boolean);

  if (!evaluated.length) return null;

  evaluated.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.endCoord.x + a.endCoord.y - (b.endCoord.x + b.endCoord.y);
  });

  return evaluated[0];
}

function runAITurn() {
  if (state.winner || state.rolling || state.pendingRoll !== null) return;
  const player = getActivePlayers()[state.currentPlayer];
  if (!player || !isAIPlayer(player.id)) return;

  const value = randomDieValue();
  diceFace.textContent = value;
  diceFace.classList.add('roll');
  setTimeout(() => diceFace.classList.remove('roll'), 650);

  if (!hasLegalMove(player.id, value)) {
    updateStatus(`${player.name} rolled ${value} and has no legal move. Turn passes.`);
    updateAIDebug([`${player.name} rolled ${value} and had no legal move.`]);
    nextPlayer();
    return;
  }

  const legalTokens = getLegalTokens(player.id, value);
  const evaluated = legalTokens.map((token) => evaluateAIMove(player, token, value)).filter(Boolean);
  const moveChoice = selectBestAIMove(player, value);

  if (!moveChoice) {
    const debugNoChoice = [`${player.name} rolled ${value} and found no strong move.`];
    updateAIDebug(debugNoChoice);
    updateStatus(`${player.name} rolled ${value} and passes due to no strong option.`);
    nextPlayer();
    return;
  }

  const optionLines = evaluated
    .sort((a, b) => b.score - a.score)
    .map((option, index) => {
      const coord = option.endCoord;
      const reasons = option.reasons.join(' / ');
      return `Option ${index + 1}: token ${option.token.slot + 1} -> ${coord.x},${coord.y} score ${option.score} [${reasons}]`;
    });

  const debugLines = [
    `${player.name} rolled ${value}. AI evaluated ${evaluated.length} move(s):`,
    ...optionLines,
    `Selected token ${moveChoice.token.slot + 1} with score ${moveChoice.score}.`,
    ...moveChoice.reasons.map((reason) => `- ${reason}`)
  ];

  updateAIDebug(debugLines);
  updateStatus(`${player.name} rolled ${value} and selected the strongest move.`);
  setTimeout(() => moveTokenWithValue(moveChoice.token, value), 300);
}

function queueAIAutoTurn() {
  const player = getActivePlayers()[state.currentPlayer];
  if (player && isAIPlayer(player.id) && !state.rolling && !state.pendingRoll && !state.winner) {
    setTimeout(runAITurn, 700);
  }
}

function randomDieValue() {
  return DIE_VALUES[Math.floor(Math.random() * DIE_VALUES.length)];
}

function animateToken(token, path, callback) {
  if (!path.length) {
    callback();
    return;
  }

  let step = 0;
  const interval = setInterval(() => {
    moveTokenToCell(token, path[step]);
    step += 1;
    if (step >= path.length) {
      clearInterval(interval);
      callback();
    }
  }, 200);
}

function getCellKey(cell) {
  return `${cell.x},${cell.y}`;
}

function isSafeCell(cell) {
  return SAFE_CELLS.has(getCellKey(cell));
}

function resolveCaptureAt(coord, currentPlayerId) {
  const targetToken = state.tokens.find((token) => {
    if (token.outside || token.playerId === currentPlayerId) return false;
    const tokenCoord = token.path[token.position];
    return tokenCoord && tokenCoord.x === coord.x && tokenCoord.y === coord.y;
  });
  if (!targetToken || isSafeCell(coord)) return null;
  killToken(targetToken);
  return targetToken;
}

function checkWinner(playerId) {
  return state.tokens
    .filter((token) => token.playerId === playerId)
    .every((token) => token.reachedTarget);
}

function declareWinner(player) {
  state.winner = player.id;
  updateStatus(`${player.name} wins! All 4 tokens reached the center.`);
  state.autoPlay = false;
  document.getElementById('autoBtn').textContent = 'Auto Play';
  showNewGameButton();
}

function startNewGame() {
  resetGame();
}

function showNewGameButton() {
  if (!newGameBtn) return;
  newGameBtn.classList.remove('hidden');
  newGameBtn.style.display = 'inline-flex';
}

function hideNewGameButton() {
  if (!newGameBtn) return;
  newGameBtn.classList.add('hidden');
  newGameBtn.style.display = 'none';
}

function updateStatus(message) {
  statusText.textContent = message;
}

function updateBoardHint() {
  if (state.pendingRoll !== null) {
    const player = getActivePlayers()[state.currentPlayer];
    boardHint.textContent = `${player.name} rolled ${state.pendingRoll}. Tap one of the highlighted tokens to move.`;
    return;
  }
  boardHint.textContent = '';
}

function updateRollButtonState() {
  const player = getActivePlayers()[state.currentPlayer];
  if (!player) return;
  const button = document.getElementById('rollBtn');

  if (state.winner || state.pendingRoll !== null || state.rolling || isAIPlayer(player.id)) {
    button.disabled = true;
    button.style.opacity = '0.55';
    updateBoardHint();
    return;
  }

  const canMove = DIE_VALUES.some((value) => hasLegalMove(player.id, value));
  button.disabled = !canMove;
  button.style.opacity = canMove ? '1' : '0.55';
  updateBoardHint();
}

function nextPlayer() {
  clearSelectedToken();
  clearPendingRoll();
  const players = getActivePlayers();
  state.currentPlayer = (state.currentPlayer + 1) % players.length;
  turnBadge.textContent = `Player ${state.currentPlayer + 1}`;
  updateRollButtonState();
  queueAIAutoTurn();
}

function rollDice() {
  const player = getActivePlayers()[state.currentPlayer];
  if (!player || state.winner || state.rolling || state.pendingRoll !== null || isAIPlayer(player.id)) return;

  const value = randomDieValue();
  diceFace.textContent = value;
  diceFace.classList.add('roll');
  setTimeout(() => diceFace.classList.remove('roll'), 650);

  if (!hasLegalMove(player.id, value)) {
    updateStatus(`${player.name} rolled ${value} and has no legal move. Turn passes.`);
    nextPlayer();
    return;
  }

  const selectedToken = getSelectedToken();
  if (selectedToken && selectedToken.playerId === player.id) {
    const path = getMovePath(selectedToken, value);
    if (path.length) {
      moveTokenWithValue(selectedToken, value);
      return;
    }
    updateStatus(`${player.name} rolled ${value}. The selected token cannot move, so the turn passes.`);
    nextPlayer();
    return;
  }

  const legalTokens = getLegalTokens(player.id, value);
  if (legalTokens.length === 1) {
    moveTokenWithValue(legalTokens[0], value);
    return;
  }

  if (state.autoPlay) {
    moveTokenWithValue(legalTokens[0], value);
    return;
  }

  state.pendingRoll = value;
  updateStatus(`${player.name} rolled ${value}. Tap one of your tokens to move.`);
  updateRollButtonState();
  updateTokenHighlights();
}

function autoPlayLoop() {
  if (!state.autoPlay || state.rolling || state.winner) return;
  rollDice();
}

function resetGame() {
  state.currentPlayer = 0;
  state.mode = 'all-human';
  state.playerCount = 4;
  state.playerTypes = buildPlayerTypes(state.mode);
  state.autoPlay = false;
  state.rolling = false;
  state.winner = null;
  state.turnBonus = false;
  state.selectedTokenId = null;
  state.pendingRoll = null;
  state.playerStatus = buildPlayerStatus();
  state.playerPaths = buildPlayerPaths();
  turnBadge.textContent = 'Player 1';
  diceFace.textContent = '?';
  if (cpuCountSelect) cpuCountSelect.value = '3';
  buildBoard();
  createTokens();
  hideNewGameButton();
  showStartScreen();
  updateStatus('Choose number of players to start.');
}

function attachEvents() {
  document.getElementById('rollBtn').addEventListener('click', () => {
    if (state.autoPlay) return;
    rollDice();
  });

  document.getElementById('autoBtn').addEventListener('click', () => {
    state.autoPlay = !state.autoPlay;
    document.getElementById('autoBtn').textContent = state.autoPlay ? 'Stop Auto Play' : 'Auto Play';
    updateStatus(state.autoPlay ? 'Auto play enabled.' : 'Auto play stopped.');
    if (state.autoPlay) {
      autoPlayLoop();
    }
  });

  document.getElementById('resetBtn').addEventListener('click', resetGame);
  if (newGameBtn) {
    newGameBtn.addEventListener('click', startNewGame);
  }

  startBtn.addEventListener('click', () => {
    state.mode = 'all-human';
    state.playerCount = Number(playerCountSelect.value);
    hideStartScreen();
    initializeGame();
  });

  startAIBtn.addEventListener('click', () => {
    state.mode = 'one-human-multiple-computers';
    const cpuCount = Number(cpuCountSelect.value);
    state.playerCount = 1 + cpuCount;
    hideStartScreen();
    initializeGame();
  });
}

attachEvents();
resetGame();
