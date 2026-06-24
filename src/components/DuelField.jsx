import React, { useState, useEffect, useRef } from 'react';
import { calculateBattleResult } from '../utils/gameEngine';
import { cardEffectsRegistry } from '../utils/cardEffects';
import CardPreview from './CardPreview';
import ToastContainer from './ToastContainer';

const DuelField = ({ playerDeck, onExit }) => {
  // QUẢN LÝ STATE TOAST
  const [toasts, setToasts] = useState([]);
  // Dùng Ref để lưu lịch sử thông báo gần nhất, tránh bị lặp do StrictMode
  const lastToastRef = useRef({ message: '', time: 0 });

  const addToast = (message, type = 'info') => {
    const now = Date.now();
    // CHẶN DOUBLE TOAST: Nếu thông báo trùng nội dung và xuất hiện cách nhau chưa tới 400ms thì bỏ qua
    if (lastToastRef.current.message === message && (now - lastToastRef.current.time) < 400) {
      return;
    }
    lastToastRef.current = { message, time: now };

    const id = now + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3500);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // KHỞI TẠO GAME STATE
  const [gameState, setGameState] = useState({
    playerLP: 8000,
    opponentLP: 8000,
    playerHand: [...playerDeck.slice(0, 5)], 
    playerDeck: [...playerDeck.slice(5)],
    opponentHand: [...playerDeck.slice(0, 5)], 
    opponentDeck: [...playerDeck.slice(5)],

    playerMonsterZone: Array(5).fill(null),
    opponentMonsterZone: Array(5).fill(null),

    playerSpellTrapZone: Array(5).fill(null),
    opponentSpellTrapZone: Array(5).fill(null),
    
    isYourTurn: true,
    currentPhase: 'MAIN_PHASE',
    turnCount: 1,

    hasSummonedMonster: false,
    hasSetSpell: false,
    hasSetTrap: false,
    isGameOver: false 
  });

  const [hoveredCard, setHoveredCard] = useState(null);
  const [selectedMyMonster, setSelectedMyMonster] = useState(null);

  // VÒNG LẶP LƯỢT CHƠI
  useEffect(() => {
    if (gameState.isGameOver) return;

    if (gameState.isYourTurn) {
      if (gameState.turnCount === 1) {
        addToast("TRẬN ĐẤU BẮT ĐẦU! Lượt 1: Bạn chỉ được triệu hồi bài, KHÔNG ĐƯỢC TẤN CÔNG!", "success");
      } else {
        addToast(`LƯỢT SỐ ${gameState.turnCount}: Bắt đầu Draw Phase!`, "info");
        autoDrawCard();
      }
    } else {
      handleOpponentTurn();
    }
  }, [gameState.isYourTurn, gameState.turnCount]); // Thêm turnCount vào dependency để kích hoạt chuẩn xác

  // HÀM RÚT BÀI TỰ ĐỘNG
  const autoDrawCard = () => {
    setGameState(prev => {
      if (prev.playerDeck.length === 0) {
        addToast("Bạn hết bài trong bộ! Bạn thua.", "error");
        return { ...prev, isGameOver: true };
      }
      const deckCopy = [...prev.playerDeck];
      const card = deckCopy.pop();
      return {
        ...prev,
        playerDeck: deckCopy,
        playerHand: [...prev.playerHand, card],
        currentPhase: 'MAIN_PHASE'
      };
    });
  };

  // GIỚI HẠN TRIỆU HỒI
  const handlePlayCardFromHand = (handIdx) => {
    if (gameState.isGameOver) return;
    if (!gameState.isYourTurn) return addToast("Không phải lượt của bạn!", "error");
    if (gameState.currentPhase !== 'MAIN_PHASE') return addToast("Chỉ có thể chơi bài trong MAIN PHASE!", "error");

    const card = gameState.playerHand[handIdx];
    const cardType = card.type.toLowerCase();

    // Cập nhật thông tin ô bên trái ngay khi click chơi bài
    setHoveredCard(card);

    if (cardType.includes("monster")) {
      if (gameState.hasSummonedMonster) {
        return addToast("Mỗi lượt bạn chỉ được triệu hồi tối đa 1 Quái vật!", "error");
      }
      
      const zoneIdx = gameState.playerMonsterZone.findIndex(z => z === null);
      if (zoneIdx === -1) return addToast("Sân quái vật đã đầy!", "error");

      const newZone = [...gameState.playerMonsterZone];
      newZone[zoneIdx] = { cardData: card, position: 'ATTACK', hasAttacked: false };

      const newHand = [...gameState.playerHand];
      newHand.splice(handIdx, 1);

      setGameState(prev => ({ 
        ...prev, 
        playerMonsterZone: newZone, 
        playerHand: newHand,
        hasSummonedMonster: true 
      }));
      addToast(`Triệu hồi thành công: ${card.name}!`, "success");
    } 
    else if (cardType.includes("spell")) {
      if (gameState.hasSetSpell) {
        return addToast("Mỗi lượt bạn chỉ được úp/chơi tối đa 1 lá bài Phép!", "error");
      }

      const zoneIdx = gameState.playerSpellTrapZone.findIndex(z => z === null);
      if (zoneIdx === -1) return addToast("Sân Phép/Bẫy đã đầy!", "error");

      const newSpellZone = [...gameState.playerSpellTrapZone];
      newSpellZone[zoneIdx] = { cardData: card, isFaceUp: false, isTrap: false };

      const newHand = [...gameState.playerHand];
      newHand.splice(handIdx, 1);

      setGameState(prev => ({ 
        ...prev, 
        playerSpellTrapZone: newSpellZone, 
        playerHand: newHand,
        hasSetSpell: true 
      }));
      addToast(`Úp thành công lá bài Phép xuống hàng dưới!`, "success");
    }
    else if (cardType.includes("trap")) {
      if (gameState.hasSetTrap) {
        return addToast("Mỗi lượt bạn chỉ được úp tối đa 1 lá bài Bẫy!", "error");
      }

      const zoneIdx = gameState.playerSpellTrapZone.findIndex(z => z === null);
      if (zoneIdx === -1) return addToast("Sân Phép/Bẫy đã đầy!", "error");

      const newSpellZone = [...gameState.playerSpellTrapZone];
      newSpellZone[zoneIdx] = { cardData: card, isFaceUp: false, isTrap: true };

      const newHand = [...gameState.playerHand];
      newHand.splice(handIdx, 1);

      setGameState(prev => ({ 
        ...prev, 
        playerSpellTrapZone: newSpellZone, 
        playerHand: newHand,
        hasSetTrap: true 
      }));
      addToast(`Úp thành công lá bài Bẫy xuống hàng dưới!`, "success");
    }
  };

  const flipSpellTrap = (zoneIdx) => {
    if (gameState.isGameOver || !gameState.isYourTurn) return;
    const zoneCard = gameState.playerSpellTrapZone[zoneIdx];
    if (!zoneCard || zoneCard.isFaceUp) return;

    setHoveredCard(zoneCard.cardData); // Hiện thông tin lên ô bên trái khi lật bài

    setGameState(prev => {
      const nextSpellZone = [...prev.playerSpellTrapZone];
      nextSpellZone[zoneIdx].isFaceUp = true;
      return { ...prev, playerSpellTrapZone: nextSpellZone };
    });

    const cardId = zoneCard.cardData.id.toString();
    const effect = cardEffectsRegistry[cardId];

    if (effect && effect.trigger === "ON_ACTIVATE") {
      setTimeout(() => {
        addToast(`KÍCH HOẠT HIỆU ỨNG: ${effect.name}!`, "success");
        effect.execute(gameState, setGameState);
      }, 300);
    } else {
      addToast(`Bạn đã lật lá bài: ${zoneCard.cardData.name}`, "info");
    }
  };

  const executeAttack = (oppZoneIdx) => {
    if (gameState.isGameOver) return;

    if (gameState.turnCount === 1) {
      setSelectedMyMonster(null);
      return addToast("Luật chơi: Lượt đầu tiên của trận đấu không được phép tấn công!", "error");
    }

    if (gameState.currentPhase !== 'BATTLE_PHASE') {
      return addToast("Hãy bấm nút 'VÀO BATTLE PHASE' trước khi ra lệnh tấn công!", "error");
    }
    if (selectedMyMonster === null) return;

    const attacker = gameState.playerMonsterZone[selectedMyMonster];
    const defender = gameState.opponentMonsterZone[oppZoneIdx];

    const isOpponentHasMonsters = gameState.opponentMonsterZone.some(zone => zone !== null);
    if (isOpponentHasMonsters && !defender) {
      setSelectedMyMonster(null);
      return addToast("Phải tiêu diệt toàn bộ quái vật trên sân đối thủ trước!", "error");
    }

    const result = calculateBattleResult(attacker, defender);
    addToast(result.message, result.attackerDestroyed ? "error" : "success");

    setGameState(prev => {
      const nextMyZone = [...prev.playerMonsterZone];
      const nextOppZone = [...prev.opponentMonsterZone];

      nextMyZone[selectedMyMonster] = result.attackerDestroyed ? null : { ...attacker, hasAttacked: true };
      if (defender && result.defenderDestroyed) nextOppZone[oppZoneIdx] = null;

      const nextOpponentLP = Math.max(0, prev.opponentLP - result.opponentLPDamage);
      let isOver = prev.isGameOver;

      if (nextOpponentLP === 0) {
        isOver = true;
        addToast("🏆 CHIẾN THẮNG TRẬN ĐẤU! Bạn nhận được thưởng 200 Vàng!", "success");
        const currentGold = Number(localStorage.getItem('ygo_gold')) || 0;
        localStorage.setItem('ygo_gold', currentGold + 200);
      }

      return {
        ...prev,
        playerMonsterZone: nextMyZone,
        opponentMonsterZone: nextOppZone,
        playerLP: Math.max(0, prev.playerLP - result.playerLPDamage),
        opponentLP: nextOpponentLP,
        isGameOver: isOver
      };
    });

    setSelectedMyMonster(null);
  };

  const handleEndTurn = () => {
    if (gameState.isGameOver) return;
    setGameState(prev => {
      const refreshedMyZone = prev.playerMonsterZone.map(zone => 
        zone ? { ...zone, hasAttacked: false } : null
      );
      return {
        ...prev,
        playerMonsterZone: refreshedMyZone,
        isYourTurn: false,
        currentPhase: 'MAIN_PHASE'
      };
    });
  };

  const handleOpponentTurn = () => {
    if (gameState.isGameOver) return;
    addToast("🤖 Lượt của Đối thủ (AI)! Đang phân tích chiến thuật...", "info");

    let currentHand = [...gameState.opponentHand];
    let currentDeck = [...gameState.opponentDeck];
    
    if (currentDeck.length > 0) {
      const drawnCard = currentDeck.pop();
      currentHand.push(drawnCard);
    }

    setTimeout(() => {
      let currentOppMonsterZone = [...gameState.opponentMonsterZone];
      const monstersInHand = currentHand.filter(card => card.type.toLowerCase().includes("monster"));
      const emptyZoneIdx = currentOppMonsterZone.findIndex(z => z === null);

      if (monstersInHand.length > 0 && emptyZoneIdx !== -1) {
        monstersInHand.sort((a, b) => (b.atk || 0) - (a.atk || 0));
        const bestMonster = monstersInHand[0];

        currentOppMonsterZone[emptyZoneIdx] = { cardData: bestMonster, position: 'ATTACK', hasAttacked: false };
        
        const cardIdxInHand = currentHand.findIndex(c => c.id === bestMonster.id);
        if (cardIdxInHand !== -1) currentHand.splice(cardIdxInHand, 1);

        addToast(`🤖 AI triệu hồi quái vật: ${bestMonster.name} (ATK: ${bestMonster.atk})!`, "error");
      }

      setGameState(prev => ({
        ...prev,
        opponentHand: currentHand,
        opponentDeck: currentDeck,
        opponentMonsterZone: currentOppMonsterZone
      }));

      setTimeout(() => {
        if (gameState.turnCount === 1) {
          addToast("🤖 Lượt 1: AI cũng không được tấn công. Kết thúc lượt!", "info");
          finishAITurn();
        } else {
          executeAIBattlePhase(currentOppMonsterZone);
        }
      }, 1500);

    }, 1500);
  };

  const executeAIBattlePhase = (aiMonsterZone) => {
    if (gameState.isGameOver) return;
    const attackingMonsters = aiMonsterZone.filter(zone => zone !== null && zone.position === 'ATTACK');
    
    if (attackingMonsters.length === 0) {
      return finishAITurn();
    }

    setGameState(prev => {
      let nextMyPlayerLP = prev.playerLP;
      let nextMyMonsterZone = [...prev.playerMonsterZone];
      let nextOppMonsterZone = [...prev.opponentMonsterZone];
      let isOver = prev.isGameOver;

      attackingMonsters.forEach(aiMonster => {
        const playerMonstersIdx = nextMyMonsterZone.map((z, idx) => z !== null ? idx : null).filter(v => v !== null);

        if (playerMonstersIdx.length === 0) {
          const dmg = aiMonster.cardData.atk || 0;
          nextMyPlayerLP = Math.max(0, nextMyPlayerLP - dmg);
          addToast(`💥 Đòn đánh hiểm! ${aiMonster.cardData.name} của AI tấn công trực tiếp, gây ${dmg} sát thương!`, "error");
        } 
        else {
          let targetIdx = playerMonstersIdx[0];
          let minAtk = nextMyMonsterZone[targetIdx].cardData.atk || 0;

          playerMonstersIdx.forEach(idx => {
            const currentAtk = nextMyMonsterZone[idx].cardData.atk || 0;
            if (currentAtk < minAtk) {
              minAtk = currentAtk;
              targetIdx = idx;
            }
          });

          const aiAtkPower = aiMonster.cardData.atk || 0;
          const playerDefPower = nextMyMonsterZone[targetIdx].position === 'ATTACK' 
            ? (nextMyMonsterZone[targetIdx].cardData.atk || 0)
            : (nextMyMonsterZone[targetIdx].cardData.def || 0);

          const diff = aiAtkPower - playerDefPower;

          if (diff > 0) {
            addToast(`⚔️ AI dùng ${aiMonster.cardData.name} tiêu diệt thành công ${nextMyMonsterZone[targetIdx].cardData.name}!`, "error");
            if (nextMyMonsterZone[targetIdx].position === 'ATTACK') {
              nextMyPlayerLP = Math.max(0, nextMyPlayerLP - diff);
            }
            nextMyMonsterZone[targetIdx] = null;
          } else if (diff === 0 && nextMyMonsterZone[targetIdx].position === 'ATTACK') {
            addToast(`⚔️ Hai quái vật cùng lao vào nhau quyết tử!`, "info");
            nextMyMonsterZone[targetIdx] = null;
            const aiIdx = nextOppMonsterZone.findIndex(z => z && z.cardData.id === aiMonster.cardData.id);
            if (aiIdx !== -1) nextOppMonsterZone[aiIdx] = null;
          } else {
            addToast(`🛡️ Sức phòng thủ quá mạnh! Đòn tấn công của AI bị bật ngược lại.`, "success");
          }
        }
      });

      if (nextMyPlayerLP === 0) {
        isOver = true;
        addToast("💀 BẠN ĐÃ THẤT BẠI! Điểm gốc (LP) đã về 0. Game Over!", "error");
      }

      return {
        ...prev,
        playerLP: nextMyPlayerLP,
        playerMonsterZone: nextMyMonsterZone,
        opponentMonsterZone: nextOppMonsterZone,
        isGameOver: isOver
      };
    });

    setTimeout(() => {
      finishAITurn();
    }, 1500);
  };

  const finishAITurn = () => {
    if (gameState.isGameOver) return;
    addToast("🤖 AI kết thúc lượt đi của mình! Đến lượt của bạn.", "success");
    setGameState(prev => ({
      ...prev,
      isYourTurn: true,
      turnCount: prev.turnCount + 1,
      hasSummonedMonster: false,
      hasSetSpell: false,
      hasSetTrap: false
    }));
  };

  const togglePosition = (zoneIdx, e) => {
    e.stopPropagation(); 
    if (gameState.isGameOver) return;
    if (!gameState.isYourTurn || gameState.currentPhase !== 'MAIN_PHASE') return;
    
    setGameState(prev => {
      const nextZone = [...prev.playerMonsterZone];
      if (nextZone[zoneIdx]) {
        const currentPosition = nextZone[zoneIdx].position;
        const newPosition = currentPosition === 'ATTACK' ? 'DEFENSE' : 'ATTACK';
        
        nextZone[zoneIdx] = {
          ...nextZone[zoneIdx],
          position: newPosition
        };
        
        addToast(`Chuyển quái vật sang thế ${newPosition === 'ATTACK' ? 'CÔNG (Dọc)' : 'THỦ (Ngang)'}!`, "info");
      }
      return { ...prev, playerMonsterZone: nextZone };
    });
  };

  const zoneStyle = {
    width: '80px', height: '115px', border: '2px dashed #444', borderRadius: '6px',
    display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
    background: '#262626', transition: 'all 0.2s ease', cursor: 'default'
  };

  return (
    <div style={{ display: 'flex', background: '#141414', color: '#fff', height: '100vh', padding: '15px', boxSizing: 'border-box', overflow: 'hidden' }}>
      
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <CardPreview card={hoveredCard} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '0 20px' }}>
        
        {/* HUD ĐIỀU KHIỂN CHUNG */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#1c1c1c', padding: '10px 20px', borderRadius: '8px' }}>
          <button onClick={onExit} style={{ background: '#dc3545', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}>
            {gameState.isGameOver ? "Rời Phòng" : "Thoát"}
          </button>
          
          <div style={{ textTransform: 'uppercase', textAlign: 'center' }}>
            <h3 style={{ margin: 0, color: gameState.isGameOver ? '#ffeb3b' : gameState.isYourTurn ? '#00e676' : '#ff4d4d' }}>
              {gameState.isGameOver ? "TRẬN ĐẤU KẾT THÚC" : gameState.isYourTurn ? "LƯỢT CỦA BẠN" : "LƯỢT ĐỐI THỦ"}
            </h3>
            <span style={{ fontSize: '11px', background: '#333', padding: '2px 8px', borderRadius: '10px' }}>
              Phase: {gameState.currentPhase}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            {gameState.isYourTurn && gameState.currentPhase === 'MAIN_PHASE' && !gameState.isGameOver && (
              <button onClick={() => setGameState(prev => ({ ...prev, currentPhase: 'BATTLE_PHASE' }))} style={{ background: '#ff9800', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>VÀO BATTLE PHASE</button>
            )}
            <button onClick={handleEndTurn} disabled={!gameState.isYourTurn || gameState.isGameOver} style={{ background: gameState.isYourTurn && !gameState.isGameOver ? '#e91e63' : '#555', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: gameState.isYourTurn && !gameState.isGameOver ? 'pointer' : 'not-allowed', fontWeight: 'bold' }}>END TURN</button>
          </div>

          <div style={{ textAlign: 'right' }}>
            <h5 style={{ margin: 0 }}>Địch LP: <span style={{ color: '#ff4d4d' }}>{gameState.opponentLP}</span></h5>
            <h5 style={{ margin: 0 }}>Ta LP: <span style={{ color: '#00e676' }}>{gameState.playerLP}</span></h5>
          </div>
        </div>

        {/* NỬA SÂN ĐỐI THỦ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '20px' }}>
            {gameState.opponentSpellTrapZone.map((zone, i) => (
              <div key={i} style={{ ...zoneStyle, height: '100px', backgroundColor: '#1b2626' }}>
                <span style={{ fontSize: '9px', color: '#335252' }}>Phép Địch</span>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '20px' }}>
            {gameState.opponentMonsterZone.map((zone, i) => (
              <div key={i} 
                onClick={() => {
                  if(zone) setHoveredCard(zone.cardData); // FIX: Click vào quái địch cũng hiện thông tin bên trái
                  if(selectedMyMonster !== null) executeAttack(i);
                }} 
                onMouseEnter={() => zone && setHoveredCard(zone.cardData)}
                style={{ ...zoneStyle, borderColor: selectedMyMonster !== null ? '#ff4d4d' : '#444', backgroundColor: selectedMyMonster !== null ? '#3d1414' : '#262626', cursor: 'pointer' }}>
                {zone ? (
                  <div style={{ width: '100%', height: '100%', transform: zone.position === 'DEFENSE' ? 'rotate(90deg) scale(0.85)' : 'none' }}>
                    <img src={zone.cardData.card_images[0].image_url_small} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }} alt="opp-monster"/>
                  </div>
                ) : <span style={{ fontSize: '10px', color: '#555' }}>Quái Địch</span>}
              </div>
            ))}
          </div>
        </div>

        <div style={{ textAlign: 'center', color: '#333', fontSize: '11px', letterSpacing: '4px' }}>=======================</div>

        {/* NỬA SÂN CỦA BẠN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '20px' }}>
            {gameState.playerMonsterZone.map((zone, i) => (
              <div key={i} 
                onClick={() => {
                  if (zone) setHoveredCard(zone.cardData); // FIX: Click vào quái ta hiện thông tin bên trái
                  if (gameState.currentPhase === 'BATTLE_PHASE' && zone && !zone.hasAttacked && !gameState.isGameOver) {
                    setSelectedMyMonster(i);
                  }
                }} 
                onMouseEnter={() => zone && setHoveredCard(zone.cardData)}
                style={{ ...zoneStyle, borderColor: zone?.hasAttacked ? '#333' : selectedMyMonster === i ? '#ffcc00' : '#00e676', cursor: 'pointer', boxShadow: selectedMyMonster === i ? '0 0 10px #ffcc00' : 'none' }}
              >
                {zone ? (
                  <>
                    <div style={{ width: '100%', height: '100%', transform: zone.position === 'DEFENSE' ? 'rotate(90deg) scale(0.85)' : 'none', opacity: zone.hasAttacked ? 0.4 : 1 }}>
                      <img src={zone.cardData.card_images[0].image_url_small} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }} alt="my-monster" />
                    </div>
                    <button onClick={(e) => togglePosition(i, e)} style={{ position: 'absolute', bottom: '-15px', left: '50%', transform: 'translateX(-50%)', fontSize: '8px', padding: '2px 6px', background: '#222', color: '#fff', border: '1px solid #555', borderRadius: '3px', cursor: 'pointer', zIndex: 10 }}>
                      {zone.position === 'ATTACK' ? 'Thủ' : 'Công'}
                    </button>
                  </>
                ) : <span style={{ fontSize: '10px', color: '#555' }}>Quái Ta</span>}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '20px' }}>
            {gameState.playerSpellTrapZone.map((zone, i) => (
              <div key={i} 
                onClick={() => {
                  if (zone) {
                    setHoveredCard(zone.cardData); // FIX: Click vào phép/bẫy của ta hiện thông tin bên trái
                    flipSpellTrap(i);
                  }
                }}
                onMouseEnter={() => zone && setHoveredCard(zone.cardData)}
                style={{ ...zoneStyle, height: '100px', backgroundColor: '#1b2626', borderColor: zone ? '#008080' : '#333', cursor: 'pointer' }}
              >
                {zone ? (
                  <div style={{ width: '100%', height: '100%' }}>
                    {zone.isFaceUp ? (
                      <img src={zone.cardData.card_images[0].image_url_small} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }} alt="spell" />
                    ) : (
                      <div style={{ width: '100%', height: '100%', background: '#4a2306', border: '2px solid #ffcc00', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', color: '#ffcc00', fontWeight: 'bold', textAlign: 'center' }}>
                        {zone.isTrap ? "TRAP\nSET" : "SPELL\nSET"}
                      </div>
                    )}
                  </div>
                ) : <span style={{ fontSize: '9px', color: '#444' }}>Phép/Bẫy</span>}
              </div>
            ))}
          </div>
        </div>

        {/* KHU VỰC BÀI TRÊN TAY */}
        <div style={{ display: 'flex', justifyContent: 'center', background: '#1c1c1c', padding: '10px', borderRadius: '10px' }}>
          <div style={{ display: 'flex', gap: '10px', minHeight: '90px', maxWidth: '100%', overflowX: 'auto' }}>
            {gameState.playerHand.map((card, idx) => (
              <div key={idx} 
                onMouseEnter={() => setHoveredCard(card)} 
                onClick={() => {
                  setHoveredCard(card); // FIX: Click vào bài trên tay cập nhật luôn ô xem trước bên trái
                  handlePlayCardFromHand(idx);
                }}
                style={{ width: '60px', height: '85px', cursor: 'pointer' }}>
                <img src={card.card_images[0].image_url_small} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }} alt="hand-card" />
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};

export default DuelField;