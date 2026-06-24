import React, { useState, useEffect, useRef } from 'react';
import { calculateBattleResult } from '../utils/gameEngine';
import { cardEffectsRegistry } from '../utils/cardEffects';
import CardPreview from './CardPreview';
import ToastContainer from './ToastContainer';

const DuelField = ({ playerDeck, onExit }) => {
  const [toasts, setToasts] = useState([]);
  const lastToastRef = useRef({ message: '', time: 0 });

  const addToast = (message, type = 'info') => {
    const now = Date.now();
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
    isGameOver: false,

    // TÍNH NĂNG 4: State phục vụ cho giai đoạn tung đồng xu đầu trận
    isCoinFlipping: true, 
    coinResult: null, // 'TA' hoặc 'ĐỊCH'
    whoGoesFirst: null // 'TA' hoặc 'ĐỊCH'
  });

  const [hoveredCard, setHoveredCard] = useState(null);
  const [selectedMyMonster, setSelectedMyMonster] = useState(null);

  // TÍNH NĂNG 4: LOGIC TUNG ĐỒNG XU ĐẦU TRẬN
  useEffect(() => {
    if (!gameState.isCoinFlipping) return;

    addToast("🪙 Đang tung đồng xu quyết định quyền đi trước...", "info");
    
    setTimeout(() => {
      const coin = Math.random() < 0.5 ? 'TA' : 'ĐỊCH';
      const goesFirst = Math.random() < 0.5 ? 'TA' : 'ĐỊCH';
      
      setGameState(prev => ({
        ...prev,
        coinResult: coin,
        whoGoesFirst: goesFirst,
        isYourTurn: goesFirst === 'TA'
      }));

      if (goesFirst === 'TA') {
        addToast(`🎉 Bạn được đi TRƯỚC (Lượt 1)! Bạn chỉ được gọi bài, KHÔNG ĐƯỢC TẤN CÔNG!`, "success");
      } else {
        addToast(`🤖 AI giành quyền đi TRƯỚC (Lượt 1)! Vui lòng đợi AI thực hiện chiến thuật.`, "error");
      }

      // Kết thúc màn hình chờ tung đồng xu sau 2.5s để người chơi kịp nhìn kết quả
      setTimeout(() => {
        setGameState(prev => ({ ...prev, isCoinFlipping: false }));
      }, 2500);

    }, 2000);
  }, []);

  // VÒNG LẶP LƯỢT CHƠI CHI TIẾT (Chỉ chạy khi đã tung xong đồng xu)
  useEffect(() => {
    if (gameState.isCoinFlipping || gameState.isGameOver) return;

    if (gameState.isYourTurn) {
      if (gameState.turnCount > 1 || gameState.whoGoesFirst === 'TA') {
        addToast(`LƯỢT SỐ ${gameState.turnCount} (BẠN): Bắt đầu Draw Phase!`, "info");
        autoDrawCard();
      }
    } else {
      handleOpponentTurn();
    }
  }, [gameState.isYourTurn, gameState.isCoinFlipping]);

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

  const handlePlayCardFromHand = (handIdx) => {
    if (gameState.isGameOver || gameState.isCoinFlipping) return;
    if (!gameState.isYourTurn) return addToast("Không phải lượt của bạn!", "error");
    if (gameState.currentPhase !== 'MAIN_PHASE') return addToast("Chỉ có thể chơi bài trong MAIN PHASE!", "error");

    const card = gameState.playerHand[handIdx];
    const cardType = card.type.toLowerCase();
    setHoveredCard(card);

    if (cardType.includes("monster")) {
      if (gameState.hasSummonedMonster) return addToast("Mỗi lượt chỉ được triệu hồi tối đa 1 Quái vật!", "error");
      
      const zoneIdx = gameState.playerMonsterZone.findIndex(z => z === null);
      if (zoneIdx === -1) return addToast("Sân quái vật đã đầy!", "error");

      const newZone = [...gameState.playerMonsterZone];
      newZone[zoneIdx] = { cardData: card, position: 'ATTACK', hasAttacked: false };

      const newHand = [...gameState.playerHand];
      newHand.splice(handIdx, 1);

      setGameState(prev => ({ ...prev, playerMonsterZone: newZone, playerHand: newHand, hasSummonedMonster: true }));
      addToast(`Triệu hồi thành công: ${card.name}!`, "success");
    } 
    else if (cardType.includes("spell")) {
      if (gameState.hasSetSpell) return addToast("Mỗi lượt chỉ được úp/chơi tối đa 1 lá bài Phép!", "error");
      const zoneIdx = gameState.playerSpellTrapZone.findIndex(z => z === null);
      if (zoneIdx === -1) return addToast("Sân Phép/Bẫy đã đầy!", "error");

      const newSpellZone = [...gameState.playerSpellTrapZone];
      newSpellZone[zoneIdx] = { cardData: card, isFaceUp: false, isTrap: false };
      const newHand = [...gameState.playerHand];
      newHand.splice(handIdx, 1);

      setGameState(prev => ({ ...prev, playerSpellTrapZone: newSpellZone, playerHand: newHand, hasSetSpell: true }));
      addToast(`Úp thành công lá bài Phép xuống hàng dưới!`, "success");
    }
    else if (cardType.includes("trap")) {
      if (gameState.hasSetTrap) return addToast("Mỗi lượt chỉ được úp tối đa 1 lá bài Bẫy!", "error");
      const zoneIdx = gameState.playerSpellTrapZone.findIndex(z => z === null);
      if (zoneIdx === -1) return addToast("Sân Phép/Bẫy đã đầy!", "error");

      const newSpellZone = [...gameState.playerSpellTrapZone];
      newSpellZone[zoneIdx] = { cardData: card, isFaceUp: false, isTrap: true };
      const newHand = [...gameState.playerHand];
      newHand.splice(handIdx, 1);

      setGameState(prev => ({ ...prev, playerSpellTrapZone: newSpellZone, playerHand: newHand, hasSetTrap: true }));
      addToast(`Úp thành công lá bài Bẫy xuống hàng dưới!`, "success");
    }
  };

  const flipSpellTrap = (zoneIdx) => {
    if (gameState.isGameOver || !gameState.isYourTurn) return;
    const zoneCard = gameState.playerSpellTrapZone[zoneIdx];
    if (!zoneCard || zoneCard.isFaceUp) return;

    setHoveredCard(zoneCard.cardData);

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

    // RULE: Lượt đầu tiên của toàn bộ trận đấu (Turn 1) không bên nào được đấm nhau
    if (gameState.turnCount === 1) {
      setSelectedMyMonster(null);
      return addToast("Luật chơi: Lượt đầu tiên của trận đấu không được phép tấn công!", "error");
    }

    if (gameState.currentPhase !== 'BATTLE_PHASE') return addToast("Hãy vào BATTLE PHASE trước!", "error");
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
    if (gameState.isGameOver || gameState.isCoinFlipping) return;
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

  // TÍNH NĂNG 3: BỘ NÃO AI THÔNG MINH HƠN (AI COMBAT LOGIC)
  const handleOpponentTurn = () => {
    if (gameState.isGameOver) return;
    addToast("🤖 Lượt của Đối thủ (AI)! Đang phân tích dữ liệu sân đấu...", "info");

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
        // AI Tư Duy: Tìm con có ATK cao nhất
        monstersInHand.sort((a, b) => (b.atk || 0) - (a.atk || 0));
        const bestMonster = monstersInHand[0];

        // LOGIC AI THÔNG MINH: Quyết định Công hay Thủ dựa trên chỉ số quân bài
        let chosenPosition = 'ATTACK';
        // Nếu ATK quá thấp (< 1200) và DEF tốt hơn hẳn ATK, AI sẽ khôn ngoan chuyển sang thủ thế hộ thân
        if ((bestMonster.atk || 0) < 1200 && (bestMonster.def || 0) > (bestMonster.atk || 0)) {
          chosenPosition = 'DEFENSE';
          addToast(`🤖 AI gọi ${bestMonster.name} ra sân ở thế PHÒNG THỦ để bảo vệ điểm gốc!`, "info");
        } else {
          addToast(`🤖 AI triệu hồi quái vật: ${bestMonster.name} (ATK: ${bestMonster.atk}) thế TIẾN CÔNG!`, "error");
        }

        currentOppMonsterZone[emptyZoneIdx] = { cardData: bestMonster, position: chosenPosition, hasAttacked: false };
        
        const cardIdxInHand = currentHand.findIndex(c => c.id === bestMonster.id);
        if (cardIdxInHand !== -1) currentHand.splice(cardIdxInHand, 1);
      }

      setGameState(prev => ({
        ...prev,
        opponentHand: currentHand,
        opponentDeck: currentDeck,
        opponentMonsterZone: currentOppMonsterZone
      }));

      // TIẾN VÀO BATTLE PHASE CỦA AI
      setTimeout(() => {
        if (gameState.turnCount === 1) {
          addToast("🤖 Lượt 1: AI tuân thủ luật cấm công đầu trận. Kết thúc lượt!", "info");
          finishAITurn();
        } else {
          executeAIBattlePhase(currentOppMonsterZone);
        }
      }, 1500);

    }, 1500);
  };

  // AI CHIẾN ĐẤU THÔNG MINH
  const executeAIBattlePhase = (aiMonsterZone) => {
    if (gameState.isGameOver) return;
    
    // AI thông minh: Chỉ những con ở thế ATTACK (Tấn Công) mới có thể đi đấm quái ta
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

        // Trường hợp 1: Sân ta trống rỗng -> AI vung kiếm đấm thẳng mặt không do dự
        if (playerMonstersIdx.length === 0) {
          const dmg = aiMonster.cardData.atk || 0;
          nextMyPlayerLP = Math.max(0, nextMyPlayerLP - dmg);
          addToast(`💥 Nguy hiểm! ${aiMonster.cardData.name} của AI tấn công trực tiếp, gây ${dmg} sát thương!`, "error");
        } 
        // Trường hợp 2: Sân ta có quái vật -> AI phân tích chiến thuật thông minh
        else {
          let targetIdx = null;
          let maxAdvantage = -99999; // Biến tính toán khoảng cách sát thương có lợi nhất cho AI

          // AI quét toàn bộ quái vật trên sân người chơi để chọn mục tiêu tối ưu nhất thay vì chọn bừa
          playerMonstersIdx.forEach(idx => {
            const myMonster = nextMyMonsterZone[idx];
            const myPower = myMonster.position === 'ATTACK' ? (myMonster.cardData.atk || 0) : (myMonster.cardData.def || 0);
            const advantage = (aiMonster.cardData.atk || 0) - myPower;

            // AI sẽ ưu tiên chọn mục tiêu nào nó có thể đấm thắng (advantage > maxAdvantage)
            if (advantage > maxAdvantage) {
              maxAdvantage = advantage;
              targetIdx = idx;
            }
          });

          // Nếu phát hiện ra mục tiêu có thể thắng, AI mới ra lệnh húc!
          if (targetIdx !== null && maxAdvantage >= 0) {
            const targetMonster = nextMyMonsterZone[targetIdx];
            
            if (maxAdvantage > 0) {
              addToast(`⚔️ AI tung đòn! ${aiMonster.cardData.name} hủy diệt quân bài ${targetMonster.cardData.name} của bạn!`, "error");
              if (targetMonster.position === 'ATTACK') {
                nextMyPlayerLP = Math.max(0, nextMyPlayerLP - maxAdvantage);
              }
              nextMyMonsterZone[targetIdx] = null; // Bài ta ra đi
            } else if (maxAdvantage === 0 && targetMonster.position === 'ATTACK') {
              // Hai con thế công bằng điểm nhau: Quyết tử cùng chết
              addToast(`⚔️ Trận đấu nảy lửa! Hai quái vật cùng mức ATK lao vào nhau nổ tung!`, "info");
              nextMyMonsterZone[targetIdx] = null;
              const aiIdx = nextOppMonsterZone.findIndex(z => z && z.cardData.id === aiMonster.cardData.id);
              if (aiIdx !== -1) nextOppMonsterZone[aiIdx] = null;
            }
          } else {
            // AI thông minh nhận ra quái của người chơi quá khỏe húc vào chỉ tự sát -> AI bỏ qua không tấn công nữa!
            addToast(`🤖 AI nhận thấy quái vật của bạn quá mạnh, quyết định giữ thế trận không công liều lĩnh.`, "info");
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
    if (gameState.isGameOver || gameState.isCoinFlipping) return;
    if (!gameState.isYourTurn || gameState.currentPhase !== 'MAIN_PHASE') return;
    
    setGameState(prev => {
      const nextZone = [...prev.playerMonsterZone];
      if (nextZone[zoneIdx]) {
        const currentPosition = nextZone[zoneIdx].position;
        const newPosition = currentPosition === 'ATTACK' ? 'DEFENSE' : 'ATTACK';
        
        nextZone[zoneIdx] = { ...nextZone[zoneIdx], position: newPosition };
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
    <div style={{ display: 'flex', background: '#141414', color: '#fff', height: '100vh', padding: '15px', boxSizing: 'border-box', overflow: 'hidden', position: 'relative' }}>
      
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* GIAO DIỆN TUNG ĐỒNG XU ĐẦU TRẬN (TÍNH NĂNG 4) */}
      {gameState.isCoinFlipping && (
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.92)', zIndex: 99999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '20px' }}>
          <div style={{ width: '120px', height: '120px', borderRadius: '50%', background: '#ffcc00', border: '6px double #fff', boxShadow: '0 0 25px #ffcc00', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px', fontWeight: 'bold', color: '#111', animation: 'spin 0.6s linear infinite' }}>
            {gameState.coinResult ? "☯" : "🪙"}
          </div>
          <h2 style={{ letterSpacing: '2px', color: '#fff', margin: 0 }}>QUYẾT ĐỊNH LƯỢT ĐI ĐẦU</h2>
          {gameState.whoGoesFirst && (
            <div style={{ fontSize: '20px', color: gameState.whoGoesFirst === 'TA' ? '#00e676' : '#ff4d4d', fontWeight: 'bold', padding: '8px 24px', background: '#222', borderRadius: '3px', border: '1px solid #444' }}>
              {gameState.whoGoesFirst === 'TA' ? "BẠN ĐI TRƯỚC" : "ĐỐI THỦ ĐI TRƯỚC"}
            </div>
          )}
          <style>{`
            @keyframes spin { 0% { transform: rotateY(0deg); } 100% { transform: rotateY(360deg); } }
          `}</style>
        </div>
      )}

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
                  if(zone) setHoveredCard(zone.cardData);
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
                  if (zone) setHoveredCard(zone.cardData);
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
                    setHoveredCard(zone.cardData);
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
                  setHoveredCard(card);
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