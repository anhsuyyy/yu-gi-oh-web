// Cấu hình tỷ lệ xuất hiện và định nghĩa độ hiếm
export const PACK_TYPES = {
  MONSTER_PACK: { id: "monster", name: "Gói Quái Vật", price: 100 },
  SPELL_TRAP_PACK: { id: "spell_trap", name: "Gói Phép & Bẫy", price: 120 },
};

// Hàm xác định độ hiếm của một lá bài dựa theo luật của bạn
export const getCardRarity = (card) => {
  const type = card.humanReadableCardType
    ? card.humanReadableCardType.toLowerCase()
    : "";
  const level = card.level || 0;

  if (type.includes("monster")) {
    if (level >= 7 || type.includes("fusion") || type.includes("ritual"))
      return { label: "Huyền Thoại", color: "#ff1493" };
    if (level >= 5) return { label: "Hiếm", color: "#1e90ff" };
    return { label: "Thường", color: "#aaaaaa" };
  } else {
    // Nếu là Spell/Trap, dựa vào từ khóa trong type để phân loại ngẫu nhiên hoặc mặc định
    if (type.includes("continuous") || type.includes("counter"))
      return { label: "Hiếm", color: "#1e90ff" };
    return { label: "Thường", color: "#aaaaaa" };
  }
};

// Hàm bốc ngẫu nhiên 5 lá từ kho bài tổng API dựa theo loại gói bài
export const openBoosterPack = (allCards, packTypeId) => {
  // Lọc bài theo đúng loại gói bài yêu cầu
  const filteredCards = allCards.filter((card) => {
    const isMonster = card.type.toLowerCase().includes("monster");
    if (packTypeId === "monster") return isMonster;
    return !isMonster; // Lấy spell/trap
  });

  if (filteredCards.length === 0) return [];

  const pulledCards = [];
  for (let i = 0; i < 5; i++) {
    const randomIndex = Math.floor(Math.random() * filteredCards.length);
    pulledCards.push(filteredCards[randomIndex]);
  }
  return pulledCards;
};
