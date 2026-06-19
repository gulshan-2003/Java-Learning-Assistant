import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import SidebarLayout from '../components/SidebarLayout';
import { 
  Play, 
  Terminal, 
  RefreshCw, 
  Code2, 
  AlertCircle,
  CheckCircle,
  HelpCircle
} from 'lucide-react';

const CODE_TEMPLATES = {
  basics: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, SpringMentor AI!");
        
        int a = 10;
        int b = 20;
        System.out.println("Sum of a and b: " + (a + b));
    }
}`,
  oop: `abstract class Employee {
    private String name;
    public Employee(String name) { this.name = name; }
    public String getName() { return name; }
    public abstract double calculateSalary();
}

class FullTimeEmployee extends Employee {
    private double base;
    public FullTimeEmployee(String name, double base) {
        super(name);
        this.base = base;
    }
    @Override
    public double calculateSalary() { return base; }
}

public class Main {
    public static void main(String[] args) {
        Employee emp = new FullTimeEmployee("John Doe", 5500.0);
        System.out.println("Employee: " + emp.getName());
        System.out.println("Salary: $" + emp.calculateSalary());
    }
}`,
  streams: `import java.util.List;
import java.util.stream.Collectors;

public class Main {
    public static void main(String[] args) {
        List<String> framework = List.of("Spring", "Hibernate", "Structs", "Spring Boot");
        
        List<String> filtered = framework.stream()
                .filter(name -> name.startsWith("Spring"))
                .map(String::toUpperCase)
                .collect(Collectors.toList());
                
        System.out.println("Filtered Frameworks: " + filtered);
    }
}`,
  exceptions: `public class Main {
    public static void main(String[] args) {
        try {
            int result = 50 / 0;
            System.out.println("Result: " + result);
        } catch (ArithmeticException e) {
            System.out.println("Exception Caught: Division by zero is prohibited.");
        } finally {
            System.out.println("Execution logic cleanup completed.");
        }
    }
}`
};

export default function CodingPlayground() {
  const [code, setCode] = useState(CODE_TEMPLATES.basics);
  const [className, setClassName] = useState('Main');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState(null); // 'success', 'error', 'timeout'

  useEffect(() => {
    // Check if code was preloaded from syllabus detail page
    const preloaded = localStorage.getItem('sandbox_code');
    if (preloaded) {
      setCode(preloaded);
      localStorage.removeItem('sandbox_code');
    }
  }, []);

  const handleTemplateSelect = (key) => {
    if (CODE_TEMPLATES[key]) {
      setCode(CODE_TEMPLATES[key]);
      setError('');
      setOutput('');
      setStatus(null);
    }
  };

  const handleRun = async () => {
    if (!code.trim() || running) return;
    setRunning(true);
    setError('');
    setOutput('');
    setStatus(null);

    try {
      const response = await api.practice.compile(code, className);
      if (response.success) {
        setOutput(response.output || '[No output returned]');
        setStatus('success');
      } else {
        if (response.isTimeout) {
          setError('Execution Timeout: Code run took more than 2 seconds.');
          setOutput(response.output || '');
          setStatus('timeout');
        } else {
          setError(response.compilationError || 'Compilation failed.');
          setStatus('error');
        }
      }
    } catch (err) {
      setError(err.message || 'Unable to connect to the compilation server.');
      setStatus('error');
    } finally {
      setRunning(false);
    }
  };

  return (
    <SidebarLayout>
      <div className="space-y-6">
        
        {/* Header bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              Java Coding Playground
            </h1>
            <p className="text-xs text-neutral-400 mt-1">
              Write, compile, and run Java code snippets with zero local setup requirements.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            {/* Template selector */}
            <select
              onChange={(e) => handleTemplateSelect(e.target.value)}
              className="px-3.5 py-2 bg-neutral-900 border border-neutral-850 hover:border-neutral-700 text-xs font-bold text-neutral-300 rounded-xl outline-none transition-all"
            >
              <option value="basics">Hello World Basics</option>
              <option value="oop">OOP Polymorphism</option>
              <option value="streams">Streams & Lambdas</option>
              <option value="exceptions">Try-Catch Exceptions</option>
            </select>

            <button
              onClick={handleRun}
              disabled={running}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-indigo-600/10 flex items-center space-x-1.5"
            >
              {running ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  <span>Compiling...</span>
                </>
              ) : (
                <>
                  <Play size={14} />
                  <span>Run Program</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Workspace layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch min-h-[60vh]">
          
          {/* Left: Code Editor panel */}
          <div className="lg:col-span-7 flex flex-col glass-card border border-neutral-800 rounded-2xl overflow-hidden">
            <div className="h-10 px-4 bg-neutral-900/40 border-b border-neutral-900 flex items-center justify-between">
              <span className="text-xs font-bold text-neutral-400 flex items-center space-x-1.5">
                <Code2 size={14} />
                <span>Source Code Editor</span>
              </span>
              <span className="text-xxs text-neutral-500 font-mono">Main.java</span>
            </div>
            
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="flex-1 p-5 w-full bg-neutral-950 font-mono text-xs text-neutral-300 outline-none leading-relaxed resize-none min-h-[50vh]"
              placeholder="Write your Java code here..."
              spellCheck="false"
            ></textarea>
          </div>

          {/* Right: Console logs panel */}
          <div className="lg:col-span-5 flex flex-col glass-card border border-neutral-800 rounded-2xl overflow-hidden bg-neutral-950">
            <div className="h-10 px-4 bg-neutral-900/40 border-b border-neutral-900 flex items-center justify-between">
              <span className="text-xs font-bold text-neutral-400 flex items-center space-x-1.5">
                <Terminal size={14} />
                <span>Console Output</span>
              </span>

              {status === 'success' && (
                <span className="text-xxs text-emerald-400 flex items-center space-x-1 font-semibold">
                  <CheckCircle size={12} />
                  <span>Exit Code: 0</span>
                </span>
              )}
              {status === 'error' && (
                <span className="text-xxs text-red-400 flex items-center space-x-1 font-semibold">
                  <AlertCircle size={12} />
                  <span>Build Failed</span>
                </span>
              )}
              {status === 'timeout' && (
                <span className="text-xxs text-amber-400 flex items-center space-x-1 font-semibold">
                  <AlertCircle size={12} />
                  <span>Timed Out</span>
                </span>
              )}
            </div>

            <div className="flex-1 p-5 font-mono text-xs leading-relaxed overflow-y-auto select-text min-h-[30vh]">
              {error && (
                <div className="text-red-400 whitespace-pre-wrap border-b border-red-500/10 pb-4 mb-4">
                  <h4 className="font-bold text-red-500 mb-1 flex items-center space-x-1">
                    <span>Compilation/Runtime Error:</span>
                  </h4>
                  {error}
                </div>
              )}

              {output ? (
                <pre className="text-emerald-400 whitespace-pre-wrap">{output}</pre>
              ) : (
                !error && (
                  <div className="h-full flex flex-col items-center justify-center text-center text-neutral-600">
                    <Terminal size={24} className="mb-2" />
                    <span className="text-xxs">Output console log is empty.<br />Click "Run Program" to execute.</span>
                  </div>
                )
              )}
            </div>
            
            <div className="p-3 border-t border-neutral-900 bg-neutral-900/10 text-neutral-500 text-xxs text-center leading-relaxed">
              Standard subprocess class-loading limits apply. Network IO, file edits, and system exit commands are restricted.
            </div>
          </div>

        </div>

      </div>
    </SidebarLayout>
  );
}
