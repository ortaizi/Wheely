"use client";
import React from "react";

export interface Testimonial {
  text: string;
  image: string;
  name: string;
  role: string;
}

export interface TestimonialsColumnProps {
  className?: string;
  testimonials: Testimonial[];
  duration?: number;
}

export const TestimonialsColumn = (props: TestimonialsColumnProps) => {
  const animationDuration = props.duration || 10;

  return (
    <div className={props.className}>
      <div
        className="flex flex-col gap-6 pb-6 bg-background animate-scroll"
        style={{
          animation: `scroll ${animationDuration}s linear infinite`,
          '--scroll-distance': '-50%'
        } as React.CSSProperties & { '--scroll-distance': string }}
      >
        {[...Array(2)].map((_, index) => (
          <React.Fragment key={index}>
            {props.testimonials.map(({ text, image, name, role }, i) => (
              <div className="p-10 rounded-3xl border shadow-lg shadow-primary/10 max-w-xs w-full" key={`${index}-${i}`}>
                <div className="text-sm leading-relaxed">{text}</div>
                <div className="mt-5">
                  <div className="font-medium tracking-tight leading-5">{name}</div>
                  <div className="leading-5 opacity-60 tracking-tight text-sm">{role}</div>
                </div>
              </div>
            ))}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};