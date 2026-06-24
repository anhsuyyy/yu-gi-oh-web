// src/utils/cardEffects.js

export const cardEffectsRegistry = {
  // Lá bài mẫu 1: Hồi máu (Ví dụ ID của lá "Dian Keto the Cure Master")
  84257608: {
    name: "Dian Keto the Cure Master",
    trigger: "ON_ACTIVATE", // Kích hoạt khi lật ngửa bài phép
    execute: (gameState, setGameState) => {
      alert("Kích hoạt hiệu ứng Dian Keto: Hồi 1000 LP!");
      setGameState((prev) => ({
        ...prev,
        playerLP: prev.playerLP + 1000,
      }));
    },
  },

  // Lá bài mẫu 2: Sát thương trực tiếp (Ví dụ ID của lá "Ooazi")
  19523799: {
    name: "Ooazi",
    trigger: "ON_ACTIVATE",
    execute: (gameState, setGameState) => {
      alert("Kích hoạt hiệu ứng Ooazi: Gây 800 sát thương lên LP đối thủ!");
      setGameState((prev) => ({
        ...prev,
        opponentLP: Math.max(0, prev.opponentLP - 800),
      }));
    },
  },

  // Lá bài mẫu 3: Diệt toàn bộ quái vật địch (Ví dụ ID của lá "Raigeki")
  12580477: {
    name: "Raigeki",
    trigger: "ON_ACTIVATE",
    execute: (gameState, setGameState) => {
      alert(
        "Kích hoạt hiệu ứng RAIGEKI!!! Tiêu diệt toàn bộ quái vật trên sân đối thủ!",
      );
      setGameState((prev) => ({
        ...prev,
        opponentMonsterZone: Array(5).fill(null), // Quét sạch quái địch về null
      }));
    },
  },
};
