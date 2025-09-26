"use client";
import { TestimonialsColumn, type Testimonial } from "@/components/ui/testimonials-columns-simple";

const testimonials: Testimonial[] = [
  {
    text: "פעם הייתי צריכה לנחש אם בית קפה באמת נגיש או לא. עם Rolly אני פשוט פותחת את המפה ורואה צבעים ותמונות אמיתיות מאנשים כמוני. בשבוע שעבר מצאתי בית קפה עם רמפה ושירותים נגישים תוך פחות מדקה.",
    image: "https://images.unsplash.com/photo-1494790108755-2616b612b1ad?w=200&h=200&fit=crop&crop=face",
    name: "דנה",
    role: "סטודנטית ומשתמשת בכיסא גלגלים",
  },
  {
    text: "כל יציאה מהבית הייתה הימור – נגיע למסעדה ונגלה שיש מדרגות או שאין חניה מתאימה. עם Rolly אני בודק מראש, וככה אנחנו יוצאים בראש שקט. אפילו גילינו מקומות חדשים שלא הכרנו שהם לגמרי נגישים.",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face",
    name: "אמיר",
    role: "אב לילדה עם מוגבלות",
  },
  {
    text: "אני שנים במאבק על פרסום מידע אמין על נגישות, ותמיד זה היה מפוזר ולא מעודכן. Rolly סוף סוף מרכז הכול במקום אחד, ועוד עם עדכונים חיים מהקהילה. אני לא רק מקבל מידע – אני גם יכול לתרום ולעזור לאחרים.",
    image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop&crop=face",
    name: "ליאור",
    role: "פעיל נגישות",
  },
  {
    text: "אני לא בכיסא גלגלים, אבל קשה לי ללכת מרחקים גדולים. בזכות Rolly אני יכולה לדעת מראש אם יש חניה נגישה קרובה לכניסה או אם יש מדרגות. זה ההבדל בין לצאת מהבית לבין לוותר על בילוי.",
    image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face",
    name: "סיון",
    role: "מתמודדת עם כאבי גב כרוניים",
  },
  {
    text: "כבר לא קל לי לעלות מדרגות, ואני גם הולך לאט יותר. Rolly הפך להיות הכלי שלי למצוא מקומות שמתאימים לקצב שלי – אם יש מעלית, אם יש ספסל קרוב, אם השירותים נגישים.",
    image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&crop=face",
    name: "יוסי",
    role: "בן 72",
  },
  {
    text: "אני מתאושש מפציעה ברגל, וכל יציאה מהבית דורשת ממני לחשוב מראש אם אצליח להיכנס למקום. Rolly חסך לי את המבוכה להגיע למסעדה ולגלות שאני לא יכול להיכנס. זה החזיר לי תחושת ביטחון.",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face",
    name: "רוני",
    role: "בחור אחרי תאונת אופניים",
  },
  {
    text: "לא תמיד חושבים על זה, אבל עגלה כפולה היא כמו כיסא גלגלים קטן. מדרגה אחת בכניסה – ואני תקועה. Rolly מציל אותי כל פעם מחדש, כשאני בודקת מראש איפה באמת אפשר להיכנס בנוחות.",
    image: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&h=200&fit=crop&crop=face",
    name: "מאיה",
    role: "אמא לעגלה עם תאומים",
  },
  {
    text: "הייתי רגיל להיתקל במידע לא ברור או חסר על מקומות. ב-Rolly המידע מוצג בצורה פשוטה וברורה, עם צבעים ואייקונים שאי אפשר לפספס. אפילו מצאתי דרך לעדכן אחרים בעצמי.",
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&h=200&fit=crop&crop=face",
    name: "אלי",
    role: "עובד הייטק עם מגבלת ראייה חלקית",
  },
  {
    text: "אחי מתנייד בכיסא גלגלים, וכל יציאה איתו דרשה תכנון מטורף. Rolly הפך את זה להרבה יותר קל. אנחנו יודעים מראש אם יש שירותים מותאמים, אם יש רמפה, ואפילו אם החניה קרובה.",
    image: "https://images.unsplash.com/photo-1507591064344-4c6ce005b128?w=200&h=200&fit=crop&crop=face",
    name: "נעמי",
    role: "אחות לאדם עם שיתוק מוחין",
  },
];

const firstColumn = testimonials.slice(0, 3);
const secondColumn = testimonials.slice(3, 6);
const thirdColumn = testimonials.slice(6, 9);

const TestimonialsDemo = () => {
  return (
    <>
      <style jsx>{`
        @keyframes scroll {
          0% {
            transform: translateY(0);
          }
          100% {
            transform: translateY(var(--scroll-distance));
          }
        }
        .animate-scroll {
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
      `}</style>

      <section className="bg-background my-20 relative">
        <div className="container z-10 mx-auto">
          <div className="flex flex-col items-center justify-center max-w-[540px] mx-auto opacity-100 transform translate-y-0">
            <div className="flex justify-center">
              <div className="border py-1 px-4 rounded-lg hebrew-text">המלצות</div>
            </div>

            <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold tracking-tighter mt-5 hebrew-text">
              מה המשתמשים שלנו אומרים
            </h2>
            <p className="text-center mt-5 opacity-75 hebrew-text">
              בואו תראו איך Rolly משנה חיים ומחזיר חופש תנועה לקהילה
            </p>
          </div>

          <div className="flex justify-center gap-6 mt-10 [mask-image:linear-gradient(to_bottom,transparent,black_25%,black_75%,transparent)] max-h-[740px] overflow-hidden">
            <TestimonialsColumn testimonials={firstColumn} duration={15} />
            <TestimonialsColumn testimonials={secondColumn} className="hidden md:block" duration={19} />
            <TestimonialsColumn testimonials={thirdColumn} className="hidden lg:block" duration={17} />
          </div>
        </div>
      </section>
    </>
  );
};

export default TestimonialsDemo;