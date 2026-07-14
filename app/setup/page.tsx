"use client";
import axiosClient from "@/lib/axiosClient";
import axios from "axios";
import { useState, useRef } from "react";
import { motion, AnimatePresence, Variants } from "framer-motion";
import {
  ArrowLeft,
  Target,
  Rocket,
  Check,
  ChevronsUpDown,
  Upload,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const roles = [
  { value: "frontend", label: "Frontend Developer" },
  { value: "backend", label: "Backend Developer" },
  { value: "fullstack", label: "Fullstack Developer" },
  { value: "data", label: "Data Analyst" },
  { value: "product", label: "Product Manager" },
];

const locations = [
  { value: "remote", label: "Remote" },
  { value: "pan-india", label: "Pan India" },
  { value: "bangalore", label: "Bangalore" },
  { value: "mumbai", label: "Mumbai" },
  { value: "noida", label: "Noida" },
];

export default function JobHunterSetup() {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const router = useRouter();
  // Form State (Updated to Arrays for Multi-select)
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [threshold, setThreshold] = useState([50]);

  // Dropdown States
  const [openRole, setOpenRole] = useState(false);
  const [openLocation, setOpenLocation] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Validation
  const isStep1Valid = selectedRoles.length > 0 && selectedLocations.length > 0;
  const isStep2Valid = resumeFile !== null;

  const nextStep = () => {
    if (step < 3) {
      setDirection(1);
      setStep((prev) => prev + 1);
    }
  };

  const prevStep = () => {
    if (step > 1) {
      setDirection(-1);
      setStep((prev) => prev - 1);
    }
  };

  const handleSubmit = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append("roles", JSON.stringify(selectedRoles));
    formData.append("locations", JSON.stringify(selectedLocations));
    if (!resumeFile) return alert("Please upload a resume before submitting.");
    formData.append("resume", resumeFile);
    formData.append("matchPercentage", threshold[0].toString());
    try {
      const response = await axiosClient.post("/api/setup", formData);
      console.log(response);
      router.push("/home");
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.log(error.response?.data);
      } else if (error instanceof Error) {
        console.log(error.message);
      } else {
        console.log("Unknown error");
      }
    }
  };

  const temp = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try {
    const response = await axiosClient.get("/api/cron/run");
    console.log(response);
    }catch (error) {
      if (axios.isAxiosError(error)) {
        console.log(error.response?.data);
      } else if (error instanceof Error) {
        console.log(error.message);
      } else {
        console.log("Unknown error");
      }
  }};
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type === "application/pdf") {
        setResumeFile(file);
      } else {
        alert("Please upload a PDF file.");
      }
    }
  };

  // Multi-select Toggle Handlers
  const toggleRole = (value: string) => {
    setSelectedRoles((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
  };

  const toggleLocation = (value: string) => {
    setSelectedLocations((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
  };

  // Helper text formatters for the trigger buttons
  const getTriggerText = (
    selectedValues: string[],
    options: { value: string; label: string }[],
    placeholder: string,
  ) => {
    if (selectedValues.length === 0) return placeholder;
    if (selectedValues.length <= 2) {
      return selectedValues
        .map((val) => options.find((opt) => opt.value === val)?.label)
        .join(", ");
    }
    return `${selectedValues.length} selected`;
  };

  const variants: Variants = {
    initial: (direction: number) => ({
      x: direction > 0 ? 50 : -50,
      opacity: 0,
    }),
    animate: {
      x: 0,
      opacity: 1,
      transition: { duration: 0.3, ease: "easeOut" },
    },
    exit: (direction: number) => ({
      x: direction > 0 ? -50 : 50,
      opacity: 0,
      transition: { duration: 0.2, ease: "easeIn" },
    }),
  };

  const getThresholdLabel = (val: number) => {
    if (val <= 60) return "✅ Balanced — Good mix of quality and quantity";
    if (val <= 80) return "🎯 Selective — Only strong matches get through";
    return "🔬 Very strict — You may miss some decent jobs";
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4 font-sans text-zinc-100">
      <div className="mb-8 flex items-center gap-2 text-zinc-200">
        <Target className="w-6 h-6 text-violet-500" />
        <span className="text-xl font-bold tracking-tight">JobHunter</span>
      </div>

      <Card className="w-full max-w-[560px] bg-zinc-900 border-zinc-800 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 left-0 w-full h-1 bg-zinc-800">
          <div
            className="h-full bg-violet-600 transition-all duration-500 ease-in-out"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        <div className="p-8 sm:p-10 min-h-[520px] flex flex-col">
          <div className="flex items-center justify-between mb-8 h-8">
            {step > 1 ? (
              <button
                onClick={prevStep}
                className="flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
            ) : (
              <div />
            )}
            <span className="text-xs font-semibold uppercase tracking-wider text-violet-500">
              Step {step} of 3
            </span>
          </div>

          <div className="flex-1 relative">
            <AnimatePresence custom={direction} mode="wait">
              {/* STEP 1 */}
              {step === 1 && (
                <motion.div
                  key="step1"
                  custom={direction}
                  variants={variants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="flex flex-col h-full space-y-6"
                >
                  <div>
                    <h2 className="text-3xl font-semibold text-white mb-2 tracking-tight">
                      What&apos;s your target role?
                    </h2>
                    <p className="text-zinc-400">
                      Select or search for the positions you want.
                    </p>
                  </div>

                  <div className="space-y-6 flex-1">
                    {/* Role Multi-Select */}
                    <div className="space-y-3">
                      <Popover open={openRole} onOpenChange={setOpenRole}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={openRole}
                            className="w-full h-14 justify-between bg-zinc-800/50 border-zinc-700 text-lg hover:bg-zinc-800 hover:text-white text-zinc-200 font-normal"
                          >
                            <span className="truncate pr-4">
                              {getTriggerText(
                                selectedRoles,
                                roles,
                                "Select target roles...",
                              )}
                            </span>
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[480px] p-0 bg-zinc-900 border-zinc-700">
                          <Command className="bg-zinc-900 text-zinc-200">
                            <CommandInput
                              placeholder="Search roles..."
                              className="text-zinc-200 h-12"
                            />
                            <CommandList>
                              <CommandEmpty>No role found.</CommandEmpty>
                              <CommandGroup>
                                {roles.map((r) => (
                                  <CommandItem
                                    key={r.value}
                                    value={r.value}
                                    onSelect={() => toggleRole(r.value)}
                                    className="text-zinc-200 aria-selected:bg-zinc-800 aria-selected:text-white cursor-pointer py-3"
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        selectedRoles.includes(r.value)
                                          ? "opacity-100 text-violet-500"
                                          : "opacity-0",
                                      )}
                                    />
                                    {r.label}
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>

                      {/* Selected Role Tags */}
                      {selectedRoles.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {selectedRoles.map((roleVal) => (
                            <span
                              key={roleVal}
                              className="flex items-center gap-1.5 bg-zinc-800 text-zinc-300 text-sm px-3 py-1.5 rounded-md border border-zinc-700"
                            >
                              {roles.find((r) => r.value === roleVal)?.label}
                              <button
                                onClick={() => toggleRole(roleVal)}
                                className="text-zinc-500 hover:text-white transition-colors"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Location Multi-Select */}
                    <div className="space-y-3">
                      <Popover
                        open={openLocation}
                        onOpenChange={setOpenLocation}
                      >
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={openLocation}
                            className="w-full h-14 justify-between bg-zinc-800/50 border-zinc-700 text-lg hover:bg-zinc-800 hover:text-white text-zinc-200 font-normal"
                          >
                            <span className="truncate pr-4">
                              {getTriggerText(
                                selectedLocations,
                                locations,
                                "Select locations...",
                              )}
                            </span>
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[480px] p-0 bg-zinc-900 border-zinc-700">
                          <Command className="bg-zinc-900 text-zinc-200">
                            <CommandInput
                              placeholder="Search location..."
                              className="text-zinc-200 h-12"
                            />
                            <CommandList>
                              <CommandEmpty>No location found.</CommandEmpty>
                              <CommandGroup>
                                {locations.map((l) => (
                                  <CommandItem
                                    key={l.value}
                                    value={l.value}
                                    onSelect={() => toggleLocation(l.value)}
                                    className="text-zinc-200 aria-selected:bg-zinc-800 aria-selected:text-white cursor-pointer py-3"
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        selectedLocations.includes(l.value)
                                          ? "opacity-100 text-violet-500"
                                          : "opacity-0",
                                      )}
                                    />
                                    {l.label}
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>

                      {/* Selected Location Tags */}
                      {selectedLocations.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {selectedLocations.map((locVal) => (
                            <span
                              key={locVal}
                              className="flex items-center gap-1.5 bg-zinc-800 text-zinc-300 text-sm px-3 py-1.5 rounded-md border border-zinc-700"
                            >
                              {locations.find((l) => l.value === locVal)?.label}
                              <button
                                onClick={() => toggleLocation(locVal)}
                                className="text-zinc-500 hover:text-white transition-colors"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      <p className="text-sm text-zinc-500 pt-1">
                        We support all Indian cities and Remote positions.
                      </p>
                    </div>
                  </div>

                  <Button
                    onClick={nextStep}
                    disabled={!isStep1Valid}
                    className="w-full h-12 mt-8 bg-violet-600 hover:bg-violet-700 hover:scale-[1.02] text-white transition-all disabled:opacity-50 disabled:hover:scale-100 rounded-lg text-lg font-medium border-0"
                  >
                    Continue &rarr;
                  </Button>
                </motion.div>
              )}

              {/* STEP 2 */}
              {step === 2 && (
                <motion.div
                  key="step2"
                  custom={direction}
                  variants={variants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="flex flex-col h-full"
                >
                  <div className="mb-6">
                    <h2 className="text-3xl font-semibold text-white mb-2 tracking-tight">
                      Upload your resume
                    </h2>
                    <p className="text-zinc-400">
                      Our AI extracts your skills to score how well jobs fit
                      you.
                    </p>
                  </div>

                  <div className="flex-1 flex flex-col justify-center">
                    <input
                      type="file"
                      accept=".pdf"
                      className="hidden"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                    />

                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className={cn(
                        "flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-xl cursor-pointer transition-colors min-h-[240px]",
                        resumeFile
                          ? "border-violet-500 bg-violet-500/10"
                          : "border-zinc-700 bg-zinc-800/30 hover:bg-zinc-800/50 hover:border-zinc-500",
                      )}
                    >
                      {resumeFile ? (
                        <>
                          <div className="w-16 h-16 bg-violet-600/20 rounded-full flex items-center justify-center mb-4">
                            <Check className="w-8 h-8 text-violet-500" />
                          </div>
                          <p className="text-lg font-medium text-white text-center">
                            {resumeFile.name}
                          </p>
                          <p className="text-sm text-zinc-400 mt-2">
                            Click to replace file
                          </p>
                        </>
                      ) : (
                        <>
                          <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mb-4">
                            <Upload className="w-8 h-8 text-zinc-400" />
                          </div>
                          <p className="text-lg font-medium text-white mb-2">
                            Click to upload PDF
                          </p>
                          <p className="text-sm text-zinc-400">
                            Maximum file size 5MB
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  <Button
                    onClick={nextStep}
                    disabled={!isStep2Valid}
                    className="w-full h-12 mt-8 bg-violet-600 hover:bg-violet-700 hover:scale-[1.02] text-white transition-all disabled:opacity-50 disabled:hover:scale-100 rounded-lg text-lg font-medium border-0"
                  >
                    Continue &rarr;
                  </Button>
                  <Button
                    onClick={temp}
                    disabled={!isStep2Valid}
                    className="w-full h-12 mt-8 bg-violet-600 hover:bg-violet-700 hover:scale-[1.02] text-white transition-all disabled:opacity-50 disabled:hover:scale-100 rounded-lg text-lg font-medium border-0"
                  >
                    JOB CALLER TEMP &rarr;
                  </Button>
                </motion.div>
              )}

              {/* STEP 3 */}
              {step === 3 && (
                <motion.div
                  key="step3"
                  custom={direction}
                  variants={variants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="flex flex-col h-full"
                >
                  <div className="mb-8">
                    <h2 className="text-3xl font-semibold text-white mb-2 tracking-tight">
                      How selective should we be?
                    </h2>
                    <p className="text-zinc-400">
                      We&apos;ll only alert you when a job scores above this
                      threshold.
                    </p>
                  </div>

                  <div className="flex-1 flex flex-col items-center justify-center space-y-12 py-8">
                    <div className="text-center">
                      <span className="text-8xl font-black text-violet-500 tracking-tighter tabular-nums">
                        {threshold[0]}
                      </span>
                    </div>

                    <div className="w-full space-y-8">
                      <Slider
                        value={threshold}
                        onValueChange={setThreshold}
                        max={90}
                        min={50}
                        step={1}
                        className="w-full [&_[role=slider]]:bg-white [&_[role=slider]]:border-violet-600 [&_[role=slider]]:border-4 [&_[role=slider]]:w-6 [&_[role=slider]]:h-6 [&_[data-radix-slider-track]>div]:bg-violet-600 [&_[data-radix-slider-track]]:bg-zinc-800"
                      />

                      <div className="text-center space-y-2">
                        <p className="text-base font-medium text-white transition-colors">
                          {getThresholdLabel(threshold[0])}
                        </p>
                        <p className="text-sm text-zinc-500">
                          You can change this anytime in Alert Settings.
                        </p>
                      </div>
                    </div>
                  </div>

                  <Button
                    onClick={handleSubmit}
                    className="w-full h-12 mt-8 bg-violet-600 hover:bg-violet-700 hover:scale-[1.02] text-white transition-all rounded-lg text-lg font-medium group border-0"
                  >
                    Start Hunting
                    <Rocket className="w-5 h-5 ml-2 group-hover:-translate-y-1 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </Card>
    </div>
  );
}
