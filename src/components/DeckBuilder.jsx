import React, { useState, useEffect } from "react";

const DeckBuilder = ({ onStartDuel }) => {
  const [cards, setCards] = useState([]);
  const [search, setSearch] = useState("");
  const [deck, setDeck] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchCards("https://db.ygoprodeck.com/api/v7/cardinfo.php?num=16&offset=0");
  }, []);

  const fetchCards = async (url) => {
    setLoading(true);
    try {
      const response = await fetch(url);
      const data = await response.json();
      setCards(data.data || []);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!search) return;
    fetchCards(`https://db.ygoprodeck.com/api/v7/cardinfo.php?fname=${search}`);
  };

  const addToDeck = (card) => {
    if (deck.length >= 60) return alert("Tối đa 60 lá!");
    setDeck([...deck, card]);
  };

  return (
    <div
      style={{
        display: "flex",
        padding: "20px",
        gap: "20px",
        background: "#121212",
        minHeight: "100vh",
        color: "#fff",
      }}
    >
      <div style={{ flex: 3 }}>
        <h3>YGO Deck Builder</h3>
        <form onSubmit={handleSearch} style={{ marginBottom: "15px" }}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ padding: "8px", width: "300px" }}
            placeholder="Nhập tên quái vật..."
          />
          <button
            type="submit"
            style={{ padding: "8px 15px", marginLeft: "10px" }}
          >
            Tìm kiếm
          </button>
        </form>
        {loading ? (
          <p>Đang tải...</p>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "15px",
            }}
          >
            {cards.map((c) => (
              <div
                key={c.id}
                style={{
                  border: "1px solid #333",
                  padding: "10px",
                  textAlign: "center",
                  background: "#1e1e1e",
                }}
              >
                <img
                  src={c.card_images[0].image_url_small}
                  style={{ width: "80px" }}
                  alt=""
                />
                <p
                  style={{
                    fontSize: "11px",
                    height: "30px",
                    overflow: "hidden",
                  }}
                >
                  {c.name}
                </p>
                <button
                  onClick={() => addToDeck(c)}
                  style={{ fontSize: "11px" }}
                >
                  + Thêm bài
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      <div
        style={{ flex: 1, borderLeft: "1px solid #333", paddingLeft: "20px" }}
      >
        <h3>Bộ bài của bạn ({deck.length})</h3>
        <button
          disabled={deck.length < 5}
          onClick={() => onStartDuel(deck)}
          style={{
            padding: "10px 20px",
            width: "100%",
            marginBottom: "15px",
            background: "green",
            color: "#fff",
            fontWeight: "bold",
          }}
        >
          {deck.length < 5 ? "Cần tối thiểu 5 lá" : "VÀO TRẬN ĐẤU"}
        </button>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "5px",
            maxHeight: "70vh",
            overflowY: "auto",
          }}
        >
          {deck.map((c, i) => (
            <img
              key={i}
              src={c.card_images[0].image_url_small}
              style={{ width: "100%" }}
              alt=""
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default DeckBuilder;
