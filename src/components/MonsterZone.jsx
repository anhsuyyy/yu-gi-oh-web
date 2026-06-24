import React from "react";

const MonsterZone = ({ zone, index, onZoneClick, onHover }) => {
  const zoneStyle = {
    width: "90px",
    height: "130px",
    border: "2px dashed #555",
    borderRadius: "6px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    position: "relative",
    background: zone ? "#000" : "transparent",
    transition: "all 0.2s",
  };

  if (!zone) {
    return (
      <div style={zoneStyle} onClick={() => onZoneClick(index)}>
        <span style={{ fontSize: "11px", color: "#555" }}>
          M-Zone {index + 1}
        </span>
      </div>
    );
  }

  // Nếu quái thế thủ, xoay ngang card 90 độ
  const imgStyle = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    borderRadius: "4px",
    transform: zone.position === "DEFENSE" ? "rotate(90deg)" : "none",
    transition: "transform 0.2s",
  };

  return (
    <div
      style={zoneStyle}
      onClick={() => onZoneClick(index)}
      onMouseEnter={() => onHover(zone.cardData)}
    >
      <img
        src={zone.cardData.card_images[0].image_url_small}
        style={imgStyle}
        alt="monster"
      />
      {zone.hasAttacked && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "12px",
            color: "red",
            fontWeight: "bold",
          }}
        >
          DONE
        </div>
      )}
    </div>
  );
};

export default React.memo(MonsterZone);
