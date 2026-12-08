// A few signs and words light up a Bible verse too, once a visit each.

const SIGNS = {
    cross: ["God forbid that I should glory, save in the cross of our Lord Jesus Christ.", "Galatians 6:14"],
    dove: ["The Spirit of God descending like a dove.", "Matthew 3:16"],
    fish: ["Follow me, and I will make you fishers of men.", "Matthew 4:19"],
    chapel: ["Upon this rock I will build my church.", "Matthew 16:18"],
    star: ["When they saw the star, they rejoiced with exceeding great joy.", "Matthew 2:10"],
};

const WORDS = [
    {
        words: ["JESUS", "JESUS CHRIST", "CHRIST"],
        verse: [
            "I am the light of the world: he that followeth me shall not walk in darkness, but shall have the light of life.",
            "John 8:12",
        ],
    },
    {
        words: ["LIGHT", "LIGHT OF THE WORLD", "SHINE"],
        verse: ["Ye are the light of the world. A city that is set on an hill cannot be hid.", "Matthew 5:14"],
    },
    {
        words: ["OPEN", "OPEN LATE", "OPEN 24/7", "COME IN", "WELCOME"],
        verse: ["Behold, I stand at the door, and knock.", "Revelation 3:20"],
    },
    { words: ["LOVE", "GOD IS LOVE"], verse: ["God is love.", "1 John 4:8"] },
    { words: ["PEACE"], verse: ["Peace I leave with you, my peace I give unto you.", "John 14:27"] },
    { words: ["HOPE"], verse: ["Now the God of hope fill you with all joy and peace in believing.", "Romans 15:13"] },
    { words: ["GRACE"], verse: ["For by grace are ye saved through faith.", "Ephesians 2:8"] },
    {
        words: ["FAITH"],
        verse: ["Now faith is the substance of things hoped for, the evidence of things not seen.", "Hebrews 11:1"],
    },
    { words: ["JOY"], verse: ["The joy of the LORD is your strength.", "Nehemiah 8:10"] },
    { words: ["LAMP"], verse: ["Thy word is a lamp unto my feet, and a light unto my path.", "Psalm 119:105"] },
    { words: ["AMEN"], verse: ["Amen. Even so, come, Lord Jesus.", "Revelation 22:20"] },
    { words: ["HE IS RISEN"], verse: ["He is not here: for he is risen, as he said.", "Matthew 28:6"] },
];

const plain = (text) =>
    String(text)
        .toUpperCase()
        .replace(/[^A-Z0-9/ ]/g, "")
        .replace(/\s+/g, " ")
        .trim();

// The verse that goes with a new item, if it has one: [text, where].
export function verseFor(item) {
    if (item.type === "stamp") return SIGNS[item.stamp] ?? null;
    if (item.type !== "words") return null;
    const said = plain(item.text);
    return WORDS.find((entry) => entry.words.includes(said))?.verse ?? null;
}
