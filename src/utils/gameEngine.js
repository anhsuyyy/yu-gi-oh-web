export const calculateBattleResult = (attacker, defender) => {
  // TRƯỜNG HỢP 1: TẤN CÔNG TRỰC TIẾP (Địch không có quái)
  if (!defender) {
    return {
      message: `${attacker.cardData.name} tấn công trực tiếp! Gây ${attacker.cardData.atk} điểm sát thương.`,
      attackerDestroyed: false,
      defenderDestroyed: false,
      playerLPDamage: 0,
      opponentLPDamage: attacker.cardData.atk,
    };
  }

  const atkPower = attacker.cardData.atk;

  // TRƯỜNG HỢP 2: ĐỊCH ĐANG Ở THẾ TẤN CÔNG (ATTACK)
  if (defender.position === "ATTACK") {
    const defPower = defender.cardData.atk; // So với ATK của địch
    const diff = atkPower - defPower;

    if (diff > 0) {
      return {
        message: `Tấn công thành công! Tiêu diệt ${defender.cardData.name} và gây ${diff} sát thương.`,
        attackerDestroyed: false,
        defenderDestroyed: true,
        playerLPDamage: 0,
        opponentLPDamage: diff,
      };
    } else if (diff === 0) {
      return {
        message: `Hai quái vật có cùng sức tấn công! Cả hai đều bị tiêu diệt.`,
        attackerDestroyed: true,
        defenderDestroyed: true,
        playerLPDamage: 0,
        opponentLPDamage: 0,
      };
    } else {
      return {
        message: `Tấn công thất bại! Quái vật của bạn bị tiêu diệt và bạn nhận ${Math.abs(diff)} sát thương.`,
        attackerDestroyed: true,
        defenderDestroyed: false,
        playerLPDamage: Math.abs(diff),
        opponentLPDamage: 0,
      };
    }
  }

  // TRƯỜNG HỢP 3: ĐỊCH ĐANG Ở THẾ PHÒNG THỦ (DEFENSE) - CẬP NHẬT MỚI Ở ĐÂY
  else {
    const defPower = defender.cardData.def || 0; // So với DEF của địch
    const diff = atkPower - defPower;

    if (diff > 0) {
      return {
        message: `Phá hủy thành công quái vật phòng thủ ${defender.cardData.name}! Không gây sát thương lên LP đối thủ.`,
        attackerDestroyed: false,
        defenderDestroyed: true,
        playerLPDamage: 0,
        opponentLPDamage: 0, // Thủ thì không mất máu
      };
    } else if (diff === 0) {
      return {
        message: `Sức công bằng sức thủ. Không có quái vật nào bị phá hủy.`,
        attackerDestroyed: true,
        defenderDestroyed: true,
        playerLPDamage: 0,
        opponentLPDamage: 0,
      };
    } else {
      return {
        message: `Không thể dội qua hàng thủ! Bạn nhận ${Math.abs(diff)} sát thương phản bật lại.`,
        attackerDestroyed: false, // Quái mình không chết, chỉ thốn thôi
        defenderDestroyed: false,
        playerLPDamage: Math.abs(diff),
        opponentLPDamage: 0,
      };
    }
  }
};
