import React, { useState, useEffect } from 'react';
import Home from './components/Home';
import DuelField from './components/DuelField';

const App = () => {
  const [allCards, setAllCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeScreen, setActiveScreen] = useState('HOME'); // Cấu hình màn hình đang hiển thị: HOME hoặc DUEL
  const [currentDeck, setCurrentDeck] = useState([]);

  // Fetch toàn bộ data bài từ API một lần duy nhất lúc mở ứng dụng
  useEffect(() => {
    fetch('https://db.ygoprodeck.com/api/v7/cardinfo.php')
      .then(res => res.json())
      .then(data => {
        setAllCards(data.data);
        setLoading(false);
      })
      .catch(err => console.error("Lỗi fetch API bài:", err));
  }, []);

  const handleStartDuel = (selectedDeck) => {
    setCurrentDeck(selectedDeck);
    setActiveScreen('DUEL');
  };

  if (loading) return <div style={{ color: '#fff', background: '#121212', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Đang tải dữ liệu 13,000+ lá bài YGOProDeck...</div>;

  return (
    <>
      {activeScreen === 'HOME' ? (
        <Home allCards={allCards} onStartDuel={handleStartDuel} />
      ) : (
        <DuelField playerDeck={currentDeck} onExit={() => setActiveScreen('HOME')} />
      )}
    </>
  );
};

export default App;