import React from 'react';
import { motion as Motion } from 'framer-motion';

const balloonColors = ['#8c7961', '#82795f', '#626d83', '#756b87', '#a08c65'];

const balloons = Array.from({ length: 15 }).map((_, i) => ({
    id: i,
    color: balloonColors[i % balloonColors.length],
    left: Math.random() * 100,
    delay: Math.random() * 2,
    duration: 4 + Math.random() * 4,
}));

const Balloons = () => {
    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
            {balloons.map((b) => (
                <Motion.div
                    key={b.id}
                    initial={{ y: '110vh', opacity: 1 }}
                    animate={{ y: '-150vh', opacity: 1 }}
                    transition={{
                        duration: b.duration * 1.5, // Move slower/smoother
                        delay: b.delay,
                        ease: "linear", // Constant speed so they don't 'stick'
                        repeat: 0
                    }}
                    style={{ left: `${b.left}%` }}
                    className="ambient-balloon absolute bottom-0 flex flex-col items-center"
                >
                    {/* Realistic CSS Balloon */}
                    <div
                        style={{
                            background: `radial-gradient(circle at 30% 25%, rgb(241 235 221 / 55%), ${b.color} 38%, #171923 115%)`,
                            boxShadow: 'inset -10px -10px 20px rgb(0 0 0 / 35%), 0 8px 26px rgb(0 0 0 / 22%)'
                        }}
                        className="relative h-16 w-12 rounded-[50%_50%_50%_50%_/_40%_40%_60%_60%] md:h-20 md:w-16"
                    >
                        {/* Highlights */}
                        <div                         className="absolute left-[20%] top-[15%] h-6 w-2 rounded-full bg-white/30 blur-[2px]"></div>

                        {/* Knot */}
                        <div
                            style={{ backgroundColor: b.color }}
                            className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-3 rounded-[50%] skew-y-12"
                        ></div>
                    </div>
                    {/* String */}
                    <div className="ambient-balloon-string h-24 w-px origin-top animate-wave"></div>
                </Motion.div>
            ))}
        </div>
    );
};

export default Balloons;
